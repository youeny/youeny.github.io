# Molecular Dynamics Simulation Protocol

**By DUAN LIAN & YAO YUAN**

---

## Step 1: Preprocessing the PDB File using pdb2pqr Web Server

### Objective

To prepare the initial PDB structure by optimizing protonation states, assigning atomic charges, and generating a PQR file suitable for molecular dynamics (MD) simulations. The processed file is then converted back to PDB format and standardized using `pdb4amber` to ensure correct atom and residue numbering, particularly in multimeric structures.

### Software & Web Server

- pdb2pqr Web Server
- AMBER 24 (for further preparation)
- Chimera / VMD (for structure visualization and validation)

### Procedure

#### 1. Preprocess the PDB file using pdb2pqr

1. Access the pdb2pqr Web Server.  
   Open the web browser and navigate to the pdb2pqr web server.

2. Upload the PDB file.  
   Click on "Choose File" and select the PDB file of the protein structure. Ensure the correct file is displayed in the upload section.

3. Set protonation and force field parameters.
   - pH setting: `7.0` (physiological condition)
   - Force Field: `AMBER`
   - Output Naming Scheme: `AMBER`

4. Generate and download the PQR file.  
   Click "Submit" to start processing. Once completed, download the PQR file and save it to the working directory.

#### 2. Convert the PQR file back to PDB format

1. Rename the PQR file.  
   Open the terminal and navigate to the directory containing the downloaded file.

```bash
mv protein.pqr protein.pdb
```

#### 3. Standardize atom and residue numbering using pdb4amber

1. Run `pdb4amber` for numbering correction.  
   `pdb4amber` is used to ensure correct atom and residue numbering, especially for multimeric proteins where chain IDs may cause overlapping numbering.

```bash
pdb4amber -i protein.pdb -o protein_o.pdb
```

This will generate a standardized `protein_o.pdb` (order) file, ensuring:

- Correct atom numbering
- Unique residue numbering for multimers
- Removal of unwanted chain identifiers

2. Validate the processed PDB file.  
   Open `protein_o.pdb` in Chimera or VMD to visually inspect structure integrity. Ensure that all chains and residues are correctly ordered without numbering conflicts.

---

## Step 2: Structure Preparation and Charge Neutralization using Chimera & tleap

### Objective

To refine the protein structure for MD simulation by:

1. Removing all hydrogen atoms to allow for automatic addition based on the AMBER force field
2. Calculating the total charge of the system and neutralizing it by adding counterions
3. Solvating the system with explicit TIP3P water molecules

### Software & Tools

- Chimera (for hydrogen removal and structure visualization)
- AMBER 24 (`tleap`) (for force field assignment, charge calculation, solvation, and ion addition)

### Procedure

#### 1. Remove all hydrogen atoms using Chimera

1. Open Chimera from the terminal.

```bash
chimera 5td9_o.pdb
```

2. In Chimera, remove all hydrogen atoms using the command:

```bash
delete element.H
```

3. Save the modified structure as:

```text
5td9_noH.pdb
```

4. Close Chimera.

#### 2. Load the structure in tleap and check charge

1. Open a terminal and navigate to the working directory.

2. Run `tleap` with the first input script (`Y.in`) to check the charge:

```bash
tleap -f Y.in
```

This script does the following:

- Loads the `ff19SB` force field for proteins and `GAFF2` for small molecules
- Loads the TIP3P water model
- Loads the PDB file (`5td9_noH.pdb`)
- Centers the protein in the simulation box
- Defines a solvent box of TIP3P water with a 13 A padding
- Checks the total charge of the system

The output should display the total charge (in this case, `-31.000000`).

#### 3. Neutralize the system and save the parameter files

1. Modify the `Y.in` script to add 31 `Na+` ions for charge neutralization.

2. Update `Y.in` as follows:

```bash
#!/bin/bash
source leaprc.protein.ff19SB
source leaprc.gaff2
source leaprc.water.tip3p

w = loadpdb ./5td9_noH.pdb
center w
solvatebox w TIP3PBOX 13 iso
addions2 w Na+ 31 # Neutralize charge by adding 31 Na+ ions
savepdb w 5td9_addWAT.pdb
check w
charge w
saveamberparm w 5td9_addWAT.top 5td9_addWAT.crd
quit
```

3. Run `tleap` with the updated script:

```bash
tleap -f Y.in
```

4. Upon successful execution, this will generate:

- `5td9_addWAT.pdb` (Protein + Water + Ions)
- `5td9_addWAT.top` (Topology file for AMBER)
- `5td9_addWAT.crd` (Coordinate file for MD simulation)

---

## Step 3: Running Molecular Dynamics (MD) Simulation using AMBER 24

### Objective

To perform energy minimization, heating, and production MD simulation using AMBER 24 on GPU (CUDA-enabled), ensuring a stable and accurate simulation of the system.

### Overview of the MD Workflow

The MD simulation consists of the following steps:

1. **Energy Minimization (`minWAT` & `minALL`)**
   - `minWAT.in`: Minimizes only water molecules while keeping the protein fixed
   - `minALL.in`: Minimizes the entire system (protein + water + ions)

2. **System Heating (`md1.in`)**
   - Gradually heats the system from 10 K to 300 K over 60 ps at constant volume (NVT ensemble)

3. **Equilibration & Production Run (`md2.in`)**
   - Runs an NPT (constant pressure, 1 atm) simulation at 300 K for 200 ns with 1000 ps (1 ns) per step

### Execution Script (`md.sh`)

```bash
#!/bin/bash
inp=5td9_addWAT

# Step 1: Minimization of water molecules
pmemd.cuda -O -i ./input/minWAT.in -o minWAT.out -p $inp.top -c $inp.crd -r minWAT.crd -ref $inp.crd

# Step 2: Minimization of all molecules
pmemd.cuda -O -i ./input/minALL.in -o minALL.out -p $inp.top -c minWAT.crd -r minALL.crd -ref minWAT.crd

# Step 3: Heating the system
pmemd.cuda -O -i ./input/md1.in -o md1.out -p $inp.top -c minALL.crd -ref minALL.crd -r md1.restrt -x md1.nc -v mdvel

# Step 4: Production run (200 ns) - Loop from 2 to 101 (each step = 1 ns)
for ((i=2;i<=101;i++)); do
  j=$((i-1))
  pmemd.cuda -O -i ./input/md2.in -o md${i}.out -p $inp.top -c md${j}.restrt -ref md${j}.restrt -r md${i}.restrt -x md${i}.nc -v mdvel
done
```

### Explanation of the Script

- `pmemd.cuda -O`: Uses CUDA-accelerated AMBER MD engine for high-performance simulation
- `-i <input file>`: Specifies the control parameters for each step
- `-o <output file>`: Saves the log of the simulation
- `-p <topology file>`: Provides the system topology generated from `tleap`
- `-c <input coordinates>`: Specifies the starting structure for each step
- `-r <restart file>`: Saves the final coordinates of the system after each step
- `-ref <reference file>`: Used for position restraints when necessary
- `-x <trajectory file>`: Saves the trajectory data for visualization in VMD/Chimera

---

## Step 4: Input Files for Each MD Stage

### Step 1: Energy Minimization of Water Molecules (`minWAT.in`)

#### Purpose of `minWAT.in`

- Fixes the protein and minimizes only the water molecules to allow them to relax around the protein
- First 1500 steps: steepest descent method (removes large energy clashes)
- Next 1500 steps: conjugate gradient method (gradually optimizes system)

```text
imin = 1,      # Perform minimization (no dynamics)
maxcyc = 3000, # Maximum 3000 minimization cycles
ncyc = 1500,   # First 1500 cycles use steepest descent, then conjugate gradient
ntb = 1,       # Periodic boundary conditions (constant volume)
ntr = 1,       # Apply positional restraints to protein
cut = 12,      # Cutoff distance for non-bonded interactions
/
Hold protein fixed
100.0
RES 1 868      # Apply a 100 kcal/mol restraint to protein residues 1-868
END
END
```

### Step 2: Energy Minimization of the Whole System (`minALL.in`)

#### Purpose of `minALL.in`

- Minimizes all molecules (protein + water + ions) to remove bad contacts before dynamics
- No restraints are applied, allowing full relaxation of the system

```text
imin = 1,      # Minimization mode
maxcyc = 3000, # Total 3000 minimization steps
ncyc = 1500,   # First 1500 steps use steepest descent, rest conjugate gradient
ntb = 1,       # Periodic boundary conditions (constant volume)
cut = 12,      # 12 A cutoff for non-bonded interactions
/
```

### Step 3: Heating the System (`md1.in`)

#### Purpose of `md1.in`

- Gradually heats the system from 10 K to 300 K over 60 ps
- Uses the Langevin thermostat (`ntt=1`) to control temperature fluctuations
- Runs at constant volume (NVT) (`ntb=1, ntp=0`)

```text
imin=0, irest=0, ntx=1,           # Starts MD simulation (not minimization), new simulation
ntpr=1000, ntwr=1000, ntwx=1000,  # Writes output every 1000 steps
nstlim=100000, dt=0.002,          # 100,000 steps x 2 fs = 200 ps simulation
tempi=10.0, temp0=300.0,          # Gradual heating from 10 K -> 300 K
ntt=1, tautp=2.0, ig=-1,          # Langevin thermostat, temperature coupling 2 ps
ntb=1, ntp=0, cut=10.0,           # Constant volume (NVT), 10 A cutoff for non-bonded interactions
ntc=2, ntf=2,                     # SHAKE constraints on bonds involving hydrogen
nrespa=1,                         # Respa multiple time step integration
iwrap=1,                          # Wrap coordinates into the primary box
&end
```

### Step 4: Equilibration & Production Run (`md2.in`)

#### Purpose of `md2.in`

- Equilibration and production run at 300 K and 1 atm pressure
- Uses NPT ensemble (constant pressure) with Langevin thermostat (`ntt=3`)
- SHAKE constraints (`ntc=2`) for hydrogen bonds to allow larger time steps
- 1000 ns production run, stored in 1000 ps (1 ns) intervals in `md.sh` loop

```text
imin=0, irest=1, ntx=5,           # Continue MD simulation from restart file
ntpr=5000, ntwr=5000, ntwx=5000,  # Write output every 5000 steps
nstlim=5000000, dt=0.002,         # 5,000,000 steps x 2 fs = 10 ns per run
tempi=300.0, temp0=300.0,         # Maintain constant temperature at 300 K
ntt=3, taup=5.0, ig=-1,           # Langevin thermostat with collision frequency of 2.0 ps^-1
gamma_ln=2.0,                     # Langevin damping coefficient (controls temperature fluctuations)
ntb=2, ntp=1, pres0=1.0,          # Constant pressure (NPT, 1 atm)
cut=10.0, ntr=0,                  # 10 A cutoff for non-bonded interactions, no restraints
ntc=2, ntf=2,                     # SHAKE constraints
nrespa=1, ioutfm=1, iwrap=1,      # Wrap coordinates into the primary simulation box
&end
```

---

## Summary of the MD Protocol

| Step | Script | Purpose |
| --- | --- | --- |
| Minimization (Water) | `minWAT.in` | Minimize water molecules while keeping the protein fixed |
| Minimization (All) | `minALL.in` | Minimize the entire system before MD simulation |
| Heating | `md1.in` | Gradual heating from 10 K to 300 K (NVT) |
| Production Run | `md2.in` | Long-term NPT simulation at 300 K and 1 atm for 200 ns |

---

## MD Simulation Monitoring and Summary

### 1. Monitoring the Simulation Progress

During an MD simulation, you can check the simulation status using the following commands.

#### Check real-time output logs

Displays the latest energy, temperature, pressure, and density data in real time. Ensures that temperature (`TEMP`) is stable (~300 K) and density (`Density`) converges (~1.0 g/cm^3 for water).

```bash
tail -f md1.out
tail -f md2.out
```

#### Check simulation progress

Shows total simulation steps, percentage completed, estimated time remaining, and performance (ns/day).

```bash
cat mdinfo
```

#### Check job status on GPU

Displays GPU utilization, memory usage, and running processes.

```bash
nvidia-smi
```

#### Check the latest restart file

Finds the most recent restart file, which can be used to continue a stopped simulation.

```bash
ls -ltr | grep restrt
```
