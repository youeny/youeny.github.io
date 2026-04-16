## Methods and Materials: Round 1 PRMT1 Sequence Design and Screening Workflow

### 0. Overall Design Strategy (Round 1)

The goal of Round 1 in this study was to generate a large number of candidate sequences under structural constraints using the deep learning–based sequence design model ProteinMPNN, without disrupting the overall fold of PRMT1 or the geometry of its key catalytic pocket, and then rank these candidates using the protein language model ESM-1v to prioritize high-confidence sequences for subsequent structural and functional validation.

The core principle of Round 1 was that **two classes of sites must be fixed (i.e., not allowed to mutate)**:

1. **Evolutionarily highly conserved positions that are identical to human PRMT1**  
   (derived from MSA-based conservation analysis: top 50% conserved positions, with the additional requirement that the most common amino acid must match the human PRMT1 residue).

2. **Pocket positions spatially proximal to key ligands (SAM/SAH) and the substrate arginine (Arg)**  
   (derived from structure-based distance filtering).

These two classes of positions were combined to generate a final fixed-residue list in your implementation. ProteinMPNN was then used to redesign only the non-fixed residues on the designated chain, thereby generating candidate sequences under combined “conservation + pocket” constraints. The designed sequences were subsequently renumbered and scored using a five-model ESM-1v ensemble, and the top 240 sequences were retained as the Round 1 screening output.

------

## 1. Homologous Sequence Collection and MSA Construction (HHblits)

### 1.1 Query Sequence

The amino acid sequence of human PRMT1 was used as the query sequence, and it served as the reference coordinate system for all downstream conservation analyses (i.e., “residue i in human PRMT1”).

### 1.2 HHblits Parameters and Homologous Sequence Retrieval

Homologous sequences were searched using the HHblits web interface with the human PRMT1 sequence as input. The parameters were fixed as follows:

- **E-value cutoff for inclusion**: `1e-5`
- **Number of iterations**: `4`
- **Min probability in hitlist (%)**: `20`
- **Max target hits**: `10000`

The resulting HHblits multiple sequence alignment (MSA) output file (FASTA-style aligned sequences) was downloaded and used as the input for downstream conservation analysis.

------

## 2. MSA-Based Residue Conservation Analysis (Custom Python Script)

### 2.1 MSA Parsing and Alignment to Non-Gap Positions in Human PRMT1

The MSA file was processed using a custom script, `compute_conservation.py`, as follows:

1. **Read the MSA**: each entry beginning with `>` was parsed as a header, and subsequent sequence lines were concatenated into a full aligned sequence string and converted to uppercase.
2. **Define the reference sequence**: the first sequence in the MSA was used as the reference sequence, `ref_seq = sequences[0]`.
3. **Establish the human coordinate system**: indices of all non-gap positions (`aa != '-'`) in the reference sequence were recorded as `aligned_positions`.
   These indices correspond to actual residue positions present in human PRMT1 and were used to project the entire MSA onto the residue coordinate system of human PRMT1.
4. **Filter all sequences**: for every sequence in the MSA, only columns corresponding to `aligned_positions` were retained, ensuring that each final column corresponds to a real residue position in human PRMT1 rather than a gap column.
5. **Length normalization**: using the filtered reference length as the standard length (approximately 371 residues in the script), all other sequences were right-padded with `'-'` as needed to ensure a consistent matrix shape.

The outputs were:

- `msa_matrix`: a character matrix of shape (number of sequences × length of human PRMT1)
- `ref_seq`: the reference sequence (used to record the amino acid identity at each human PRMT1 position)

------

### 2.2 Definition and Calculation Logic of the Conservation Score (Including Script Details)

For each position (human PRMT1 residue i, reported in 1-based indexing), the script performed the following:

1. Collect all symbols in that column (20 amino acids + gap `'-'`) and count their frequencies.
2. Sort the frequencies in descending order to identify the most common symbol.
3. **If the most common symbol is a gap (`'-'`)**:
   - If a second most common symbol exists, use it as `most_common_aa`;
   - If no non-gap consensus symbol can be obtained, skip this position (i.e., do not include it in the scored list).
4. Define the conservation score at this position as:

\[
\text{Conservation}(i) = \frac{\text{count(most\_common\_aa)}}{\text{sum(counts of all symbols)}}
\]

Note that the denominator includes all symbols in the column, including gaps. Therefore, this score reflects not only amino acid agreement but also the proportion of gaps at that position.

5. Simultaneously record the amino acid in the reference sequence at this position as `human_aa = ref_seq[i]` (the script directly takes the corresponding character from `ref_seq`).

The final output for each position was:
`(position index, conservation score, most common amino acid, human PRMT1 amino acid)`

The script also recorded the full amino acid frequency dictionary for each position for traceability.

------

### 2.3 Selection of the Top 50% Conserved Positions + Filtering for Consistency with Human PRMT1

The script ranked all positions by conservation score in descending order and selected the **top 50%** as highly conserved positions.

A stricter filter was then applied:
only positions satisfying

- `most_common_aa == human_aa`

were retained.

In other words, the consensus amino acid in the MSA had to match the amino acid present at the corresponding position in human PRMT1. This avoided incorrectly fixing positions that were conserved in general but where the human residue represented a minority state.

The final set of conserved positions generated by this step served as one of the main sources for downstream construction of fixed residues.

------

### 2.4 Output Files (Conservation Analysis Results)

The script generated three files:

1. `conservation_scores.txt`: conservation score, consensus amino acid, and human amino acid for all positions
2. `top_50_percent_positions_filtered.txt`: the final list of residue indices that are both in the top 50% conserved positions and consistent with human PRMT1
3. `amino_acid_frequencies.txt`: frequency statistics of all symbols (including gaps) at each position

------

## 3. Identification of Key Ligand-Proximal Residues (Structure-Based Distance Filtering, Bio.PDB Script)

### 3.1 Structural Model and Ligand Definition

A complex PDB structure containing the PRMT1 dimer, cofactors, and a substrate fragment was used:

- `dimer_PRMT1_RGG_SAM.pdb`

Ligands were defined precisely by residue name + chain ID + residue number:

- Cofactor (labeled as SAH in the script):
  - `"SAH"`, chain `"B"`, resid `401`
  - `"SAH"`, chain `"C"`, resid `401`
- Substrate arginine (the Arg residue in the RGG peptide, labeled as ARG in the script):
  - `"ARG"`, chain `"D"`, resid `9`

> Note: the script strictly matches both `resname` and `resid`, so the PDB file must use exactly the same identifiers; otherwise the ligand atom set cannot be found.

------

### 3.2 Proximity Definition (Dual Thresholds for Backbone and Side Chain)

For each protein residue (excluding HETATM entries, water molecules, and the ligand itself), the script iterated over all atoms in the residue and computed the minimum distance between that atom and any ligand atom:

- For backbone atoms (`N, CA, C, O`), the threshold was `cutoff_bb = 6.0 Å`
- For side-chain atoms (all atoms other than the backbone atoms above), the threshold was `cutoff_sc = 5.0 Å`

If any atom in a residue satisfied the corresponding threshold, that residue was considered proximal to the ligand and added to the proximity set (the returned information included chain ID, residue number, and three-letter residue name).

------

### 3.3 Independent Calculation of Three Proximity Sets and Output

The script separately generated:

- the residue set proximal to SAH (chain B, resid 401)
- the residue set proximal to SAH (chain C, resid 401)
- the residue set proximal to substrate Arg (chain D, resid 9)

Both the full residue information and the residue-number-only lists were written to `output.txt` and also printed to the terminal for manual inspection.

------

## 4. Construction of the Fixed Residue Set and Constrained ProteinMPNN Design

### 4.1 Sources of Fixed Residues and Merging Strategy

The set of fixed residues used for ProteinMPNN design came from two sources:

1. **Top 50% conserved positions consistent with human PRMT1** derived from the MSA  
   (to preserve global structural stability and key conserved features)
2. **Ligand/substrate-proximal residues** derived from the structure  
   (to preserve the SAM/SAH pocket and substrate recognition environment)

In practice, these two sources were combined into a final explicit list of fixed residue indices (space-separated), assigned to the bash variable `fixed_positions="..."`, and provided to the ProteinMPNN fixed-position JSONL generation script.

------

### 4.2 ProteinMPNN Execution Workflow (Multi-Chain Parsing, Design Chain Assignment, Fixed Residue Encoding)

ProteinMPNN was run using a bash script with the following key steps:

#### 4.2.1 Activate the Environment

```bash
source ~/ProteinMPNN/proteinmpnn_env/bin/activate
```

#### 4.2.2 Input and Output Paths

- Input PDB folder: `/home/yy/ProteinMPNN/PRMT1/`
- Output directory: `/home/yy/ProteinMPNN/outputs/PRMT1_designed_fixed_0826`

#### 4.2.3 Generate the JSONL Files Required by ProteinMPNN

1. Parse the multi-chain PDB file(s) to generate `parsed_pdbs.jsonl`:

```bash
python ./helper_scripts/parse_multiple_chains.py \
  --input_path=$folder_with_pdbs \
  --output_path=$path_for_parsed_chains
```

2. Specify the design chain (only chain C was redesigned; all other chains were fixed as structural context):

- `chains_to_design="C"`

```bash
python ./helper_scripts/assign_fixed_chains.py \
  --input_path=$path_for_parsed_chains \
  --output_path=$path_for_assigned_chains \
  --chain_list "$chains_to_design"
```

3. Write the fixed residue set (applied only to the design chain, generating `fixed_pdbs.jsonl`):

```bash
python ./helper_scripts/make_fixed_positions_dict.py \
  --input_path=$path_for_parsed_chains \
  --output_path=$path_for_fixed_positions \
  --chain_list "$chains_to_design" \
  --position_list "$fixed_positions"
```

ProteinMPNN parameters were set as follows:

- Number of sequences generated per target: `--num_seq_per_target 100`
- Sampling temperature: `--sampling_temp "0.1 0.2 0.3"`  
  (low temperatures bias sampling toward higher-probability amino acids)
- Batch size: `--batch_size 4`
- Omitted amino acids: `--omit_AAs "C"`  
  (cysteine was disallowed to reduce the risk of unintended disulfide bond formation or oxidation sensitivity)

Execution command:

```bash
python ./protein_mpnn_run.py \
  --jsonl_path $path_for_parsed_chains \
  --chain_id_jsonl $path_for_assigned_chains \
  --fixed_positions_jsonl $path_for_fixed_positions \
  --out_folder $output_dir \
  --num_seq_per_target 100 \
  --sampling_temp "0.1 0.2 0.3" \
  --batch_size 4 \
  --omit_AAs "C"
```

Output: ProteinMPNN generated designed sequences in the output directory (FASTA or related output formats), which were used as the input pool for downstream language-model scoring.

------

## 5. Renumbering Designed Sequences (Unified IDs for Tracking)

Because FASTA headers produced by ProteinMPNN may contain complex information (e.g., multiple fields, paths, model identifiers), a custom script was used to renumber the designed sequences to ensure one-to-one correspondence between the sequence set and downstream scoring tables.

Script logic:

1. Read the original FASTA file: `dimer_PRMT1_SAM.fa`
2. Ignore the original headers and extract only the sequences, allowing multi-line sequences to be concatenated
3. Renumber the sequences in order of appearance as `1..N`
4. Output them in FASTA-like format to `sorted_sequences.txt`  
   (although the file extension is `.txt`, the content format is `> i` followed by the sequence)

This step ensured that the IDs in the downstream ESM-1v scoring results matched the sequences exactly.

------

## 6. ESM-1v Five-Model Ensemble Scoring (Sequence Language Model Filtering)

### 6.1 Model Composition and Ensemble Strategy

A five-model ensemble composed of ESM-1v models trained with different random seeds was used:

- `esm1v_t33_650M_UR90S_1`
- `esm1v_t33_650M_UR90S_2`
- `esm1v_t33_650M_UR90S_3`
- `esm1v_t33_650M_UR90S_4`
- `esm1v_t33_650M_UR90S_5`

Each model independently computed a score for every sequence, and the average of the five scores was used as the ensemble score for ranking and filtering.

------

### 6.2 FASTA Input Parsing

A custom `read_fasta()` function was used to parse a FASTA file (e.g., `9bh4_renamed.fa`) into a list of `(identifier, sequence)` pairs. The identifier came from the header (with the leading `>` removed), and sequence lines were concatenated into a continuous string.

------

### 6.3 Definition of the Single-Model Score: Mean Per-Residue Log-Likelihood

For each sequence and each model, the “mean per-residue log-likelihood” was calculated as follows:

1. Convert the sequence into tokens using the model-specific alphabet and `batch_converter`.
2. Run a forward pass to obtain logits (without gradient calculation).
3. Apply `log_softmax` to obtain the log-probability of each amino acid token at each position.
4. Remove special tokens (BOS/EOS) and align the logits with the labels.
5. Use `torch.gather` to extract the log-probability assigned to the true amino acid token at each position.
6. Take the average over the full sequence as the model score (mean token log-probability).

A higher score (i.e., less negative) indicates that the sequence is more “natural-like” according to the statistical distribution learned by the model.

------

### 6.4 Sequential Scoring Across Five Models and Memory Management

Because a single ESM-1v model is large, a sequential loading strategy was used to reduce GPU memory usage:

- For `i = 1..5`:
  - Load `esm1v_t33_650M_UR90S_i`
  - Move the model to GPU (if available) and score all sequences one by one
  - Save the score of that model for each sequence
  - Delete the model object and clear GPU/Python memory (`torch.cuda.empty_cache()` + `gc.collect()`)

------

### 6.5 Output Score Table (Excel)

Scores from all five models, along with the average score, were written to an Excel file:

- Output: `esm1v_ensemble_scores.xlsx`
- Columns:
  - `ID`
  - `Score_model_1` … `Score_model_5`
  - `Average_score` (average of the five models)

------

## 7. Selection of the Top 240 Sequences Based on the ESM-1v Ensemble Score

All designed sequences were ranked by `Average_score` in descending order, and the top **240** sequences were retained as the final priority candidate set from Round 1, for downstream structural filtering (e.g., AlphaFold, MD, pocket geometry, energy functions) or experimental validation (expression, purification, methyltransferase activity assays, etc.).

## 8.1 Objective

Large-scale AlphaFold3 (AF3) structure prediction was performed on the top 240 PRMT1 candidate sequences selected by the Round 1 ESM-1v ensemble filter, constructing **homodimer models** and repeating prediction across multiple random seeds (`seed = 1–10`) to evaluate:

- folding stability
- consistency of dimer assembly
- prediction stability across seeds
- structural confidence (pLDDT / PAE, etc.)

Total prediction scale:

\[
240 \text{ sequences} \times 10 \text{ seeds} = 2400 \text{ AF3 runs}
\]

------

## 8.2 Input File Preparation

### 8.2.1 Input Sequence File

Example file path:

```bash
~/AF3/alphafold3/top240/2nd/top240_sequences.txt
```

Required format (FASTA):

```text
>1
SEQUENCE1
>2
SEQUENCE2
...
>240
SEQUENCE240
```

Requirements:

- one sequence per line
- header contains only the sequence number
- no spaces

------

## 8.3 Step 1: Batch Generation of AF3 JSON Input Files (Homodimer Construction)

### 8.3.1 Input and Output Directory Settings

```bash
AF_INPUT=~/AF3/alphafold3/af_input/top240_2nd
MPNN_FILE=~/AF3/alphafold3/top240/2nd/top240_sequences.txt

mkdir -p "$AF_INPUT"
```

------

### 8.3.2 Generate JSON Files (Each Sequence × 10 Seeds)

⚠ Important: a separate JSON file must be generated for each seed to avoid overwriting results.

### Script

```bash
#!/bin/bash

AF_INPUT=~/AF3/alphafold3/af_input/top240_2nd
MPNN_FILE=~/AF3/alphafold3/top240/2nd/top240_sequences.txt

mkdir -p "$AF_INPUT"

while read -r line; do
    if [[ $line == ">"* ]]; then
        ID=$(echo "$line" | tr -d ">" | tr -d " ")
        SEQUENCE=""
    else
        SEQUENCE=$line

        # Generate 10 seeds for each sequence
        for seed in {1..10}; do

            JSON_FILE="$AF_INPUT/dimer_${ID}_seed${seed}.json"

            cat <<EOF > "$JSON_FILE"
{
  "name": "dimer_${ID}_seed${seed}",
  "sequences": [
    {
      "protein": {
        "id": ["A"],
        "sequence": "$SEQUENCE"
      }
    },
    {
      "protein": {
        "id": ["B"],
        "sequence": "$SEQUENCE"
      }
    }
  ],
  "modelSeeds": [$seed],
  "dialect": "alphafold3",
  "version": 1
}
EOF

            echo "✅ Created: $JSON_FILE"
        done
    fi
done < "$MPNN_FILE"

echo "🎉 All JSON files created."
```

------

### 8.3.3 JSON Structure Description

Each JSON file represents:

- one sequence
- one random seed
- one homodimer structure prediction

JSON structure:

```json
{
  "name": "dimer_37_seed5",
  "sequences": [
    {"protein": {"id": ["A"], "sequence": "SEQ"}},
    {"protein": {"id": ["B"], "sequence": "SEQ"}}
  ],
  "modelSeeds": [5],
  "dialect": "alphafold3",
  "version": 1
}
```

Notes:

- chain A and chain B have identical sequences (homodimer)
- each seed is predicted independently
- the output filename contains both the sequence ID and seed number

------

# Protocol 9: Batch AlphaFold3 Prediction

------

## 9.1 Environment Preparation

### Path Variables

```bash
AF_INPUT=~/AF3/alphafold3/af_input/top240_2nd
AF_OUTPUT=~/AF3/alphafold3/af_output/top240_2nd
MODEL_DIR=~/AF3/model
DB_DIR=~/public_databases

mkdir -p "$AF_OUTPUT"
```

------

## 9.2 Batch AF3 Execution with Docker

### Batch Run Script

```bash
#!/bin/bash

AF_INPUT=~/AF3/alphafold3/af_input/top240_2nd
AF_OUTPUT=~/AF3/alphafold3/af_output/top240_2nd
MODEL_DIR=~/AF3/model
DB_DIR=~/public_databases

mkdir -p "$AF_OUTPUT"

for JSON_FILE in "$AF_INPUT"/dimer_*.json; do

    BASENAME=$(basename "$JSON_FILE" .json)

    echo "🚀 Running AlphaFold3 for: $BASENAME"

    docker run -it --rm \
        --volume "$AF_INPUT":/root/af_input \
        --volume "$AF_OUTPUT":/root/af_output \
        --volume "$MODEL_DIR":/root/models \
        --volume "$DB_DIR":/root/public_databases \
        --gpus all \
        alphafold3 \
        python run_alphafold.py \
        --json_path=/root/af_input/"$BASENAME".json \
        --model_dir=/root/models \
        --db_dir=/root/public_databases \
        --output_dir=/root/af_output/"$BASENAME"

    echo "🎯 Finished: $BASENAME"

done

echo "🎉 All AF3 dimer predictions completed."
```

------

## 9.3 Execution Logic

For each input file:

```text
dimer_XX_seedY.json
```

a corresponding output directory is generated:

```text
af_output/top240_2nd/dimer_XX_seedY/
```

Each directory contains:

- predicted structure file(s)
- confidence metrics
- PAE files
- possibly ranking files

Total number of output directories:

```text
240 sequences × 10 seeds = 2400 folders
```

# 11: ProteinMPNN `score_only` Scoring of AF3 Output Structures and Top 50 Selection

## 11.1 Objective

ProteinMPNN `score_only` scoring was applied to AF3-predicted dimer structures to further select high-quality candidates (Top 50) from the Top 240 sequences. At this stage, ProteinMPNN does not generate new sequences; it only scores the given structures, providing a structure–sequence consistency/designability signal.

------

## 11.2 Input and Output

### Input

- AF3 output root directory (example):
  - `OUTPUT_DIR=~/AF3/alphafold3/af_output/top240`
- Each AF3 prediction directory is expected to contain model CIF files matching:
  - `$OUTPUT_DIR/dimer_*/dimer_*/dimer_*_model.cif`

### Output

- Score summary CSV:
  - `mpnn_scores.csv`
  - Header: `ID,Score`

------

## 11.3 Step 1: Activate the Environment and Define Variables

```bash
source ~/ProteinMPNN/proteinmpnn_env/bin/activate

OUTPUT_DIR=~/AF3/alphafold3/af_output/top240
MPNN_SCRIPT=~/ProteinMPNN/protein_mpnn_run.py
RESULT_CSV="mpnn_scores.csv"

echo "ID,Score" > "$RESULT_CSV"
```

------

## 11.4 Step 2: Iterate Over AF3 Model Structures and Perform `score_only` Scoring (Core Step)

### Logic (Exactly Corresponding to Your Script)

1. Find each model CIF under `$OUTPUT_DIR` using the glob:
   `"$OUTPUT_DIR"/dimer_*/dimer_*/dimer_*_model.cif`
2. For each CIF:
   - extract the ID (remove the `_model.cif` suffix from the filename)
   - create a temporary directory
   - copy the CIF into the temporary directory and rename it as `${ID}.cif`
   - call ProteinMPNN with `--score_only 1`
   - extract the last field of the line containing “Score:” as the final score
   - write the result to `mpnn_scores.csv`
   - delete the temporary directory

### Script

```bash
#!/bin/bash
source ~/ProteinMPNN/proteinmpnn_env/bin/activate

OUTPUT_DIR=~/AF3/alphafold3/af_output/top240
MPNN_SCRIPT=~/ProteinMPNN/protein_mpnn_run.py
RESULT_CSV="mpnn_scores.csv"

echo "ID,Score" > "$RESULT_CSV"

for CIF_PATH in "$OUTPUT_DIR"/dimer_*/dimer_*/dimer_*_model.cif; do
    ID=$(basename "$CIF_PATH" _model.cif)

    TMP_DIR=$(mktemp -d)
    cp "$CIF_PATH" "$TMP_DIR/${ID}.cif"

    SCORE=$(python "$MPNN_SCRIPT" \
        --score_only 1 \
        --pdb_path "$TMP_DIR/${ID}.cif" \
        --out_folder "$TMP_DIR" \
        --num_seq_per_target 1 \
        --sampling_temp "0.1" \
        | grep "Score:" | awk '{print $NF}')

    echo "$ID,$SCORE" >> "$RESULT_CSV"
    rm -rf "$TMP_DIR"
    echo "✅ Scoring completed: $ID → $SCORE"
done

echo "🎉 All structure scoring completed! Results saved to $RESULT_CSV"
```

------

## 11.5 Step 3: Select the Top 50 Based on the ProteinMPNN Score

You mentioned “select top 50”; the most common procedure is to sort by score and retain the top 50. For example:

```bash
# Remove the header, sort by Score in descending order, and keep the top 50
tail -n +2 mpnn_scores.csv | sort -t, -k2,2gr | head -n 50 > top50_mpnn.csv
```

Output:

- `top50_mpnn.csv`: Top 50 `ID,Score` pairs

> Note: in the subsequent “Top50 complex AF3” step, you will need a FASTA/sequence file, so the Top 50 IDs must be mapped back to their corresponding sequences (unless you already prepared those 50 sequences directly in `top50_sequences.txt`).

------

# Protocol 12: AF3 Complex Structure Prediction for the Top 50 Sequences (A/B Dimer + RGG Substrate + Dual SAM)

> This AF3 round differs from the earlier dimer-only prediction:
>
> - **protein chains**: A and B (the same designed sequence, forming a dimer)
> - **substrate chain**: C (fixed RGG sequence)
> - **ligands**: E and F (two SAM molecules, provided as SMILES)

------

## 12.1 Input and Output

### Input

- Top 50 sequence file (FASTA-like: header + single-line sequence):
  - `MPNN_FILE=~/AF3/alphafold3/generate_json_file/sorted_sequences.txt`
  - Note: the script ignores the original header ID and instead uses an internal counter `COUNT=1,2,3,...` to generate `Complexes_MPNN_COUNT`

### Output

- AF3 input JSON files:
  - `AF_INPUT=~/AF3/alphafold3/af_input`
  - filenames: `Complexes_MPNN_1.json`, `Complexes_MPNN_2.json`, ...
- AF3 output directory  
  (recommended to be separated, e.g., `af_output/top50_2nd`, which is what your later collection script assumes):
  - `ROOT=~/AF3/alphafold3/af_output/top50_2nd`

------

## 12.2 Step 1: Batch Generation of Complex JSON Files (Exactly Corresponding to Your Script)

### Fixed Substrate Sequence (Chain C)

The RGG substrate sequence is fixed as:

```text
GRGGPGGMRGGRGGLMDRGGPGGMFRGGRGGDRGG
```

### Fixed SAM (Chains E/F) SMILES

The SMILES string defined in your script is:

```text
C[S+](CC[C@@H](C(=O)[O-])N)C[C@@H]1[C@H]([C@H]([C@@H](O1)N2C=NC3=C(N=CN=C32)N)O)O
```

### JSON Structure (Key Points)

- chains A and B share the same sequence: `"id": ["A","B"]`
- chain C is the substrate chain: `"id":["C"]`
- chains E and F are ligands: `"id":["E","F"]`
- `modelSeeds` is fixed as `[10]` in your script

### Generation Script

```bash
#!/bin/bash

AF_INPUT=~/AF3/alphafold3/af_input
MPNN_FILE=~/AF3/alphafold3/generate_json_file/sorted_sequences.txt

mkdir -p "$AF_INPUT"

COUNT=1
while read -r line; do
    if [[ $line == ">"* ]]; then
        ID=$(echo "$line" | tr -d ">" | tr -d " ")
        SEQUENCE=""
    else
        SEQUENCE=$line
        JSON_FILE="$AF_INPUT/Complexes_MPNN_${COUNT}.json"

        cat <<EOF > "$JSON_FILE"
{
    "name": "Complexes_MPNN_${COUNT}",
    "modelSeeds": [10],
    "sequences": [
        {
            "protein": {
                "id": ["A", "B"],
                "sequence": "$SEQUENCE"
            }
        },
        {
            "protein": {
                "id": ["C"],
                "sequence": "GRGGPGGMRGGRGGLMDRGGPGGMFRGGRGGDRGG"
            }
        },
        {
            "ligand": {
              "id": ["E", "F"],
              "smiles": "C[S+](CC[C@@H](C(=O)[O-])N)C[C@@H]1[C@H]([C@H]([C@@H](O1)N2C=NC3=C(N=CN=C32)N)O)O"
            }
        }
    ],
    "dialect": "alphafold3",
    "version": 1
}
EOF
        echo "✅ JSON file created: $JSON_FILE"
        ((COUNT++))
    fi
done < "$MPNN_FILE"

echo "🎉 All JSON files created!"
```

> Note: the numbering `COUNT` is independent of the original sequence header ID. All downstream analyses (distance calculation, scoring, etc.) are grouped based on this counter (i.e., MPNN_1, MPNN_2, MPNN_3, ...).

------

## 12.3 Step 2: Run AF3 (Complex Prediction)

You did not re-include the Docker script for this stage, but the execution logic is the same as for the dimer batch prediction above: iterate over `Complexes_MPNN_*.json`, run each JSON independently, and write output to directories such as `af_output/top50_2nd/Complexes_MPNN_X_seedY/` (your downstream collection script assumes this seed/sample hierarchy exists).

------

# Protocol 13: Collect and Rename AF3 Output CIF Files (for Batch Distance Analysis)

## 13.1 Objective

Because AF3 complex prediction outputs are nested deeply in directories (including seed and sample levels), all `model.cif` files were collected into a single directory and renamed as:

```text
ID_SEED_SAMPLE.cif
```

For example:

- `8_0_3.cif` means ID = 8, seed = 0, sample = 3

------

## 13.2 Input and Output

- Input AF3 output root directory:
  - `ROOT=~/AF3/alphafold3/af_output/top50_2nd`
- Output collection directory:
  - `DEST=./top50_cif_2nd`

------

## 13.3 Execution Script (Exactly Corresponding to the Script You Provided)

```bash
#!/bin/bash
set -euo pipefail

ROOT=~/AF3/alphafold3/af_output/top50_2nd
DEST=./top50_cif_2nd
mkdir -p "$DEST"

echo "🔍 Scanning: $ROOT"

find "$ROOT" -maxdepth 1 -type d -name "Complexes_MPNN_*_seed*" | while read -r TOPDIR; do
  BASENAME=$(basename "$TOPDIR")

  if [[ "$BASENAME" =~ ^Complexes_MPNN_([0-9]+)_seed([0-9]+)$ ]]; then
    ID="${BASH_REMATCH[1]}"
    SEED="${BASH_REMATCH[2]}"
  else
    echo "⚠️  Skip: cannot parse ID/SEED from $BASENAME"
    continue
  fi

  SUBDIR="$TOPDIR/complexes_mpnn_${ID}_seed${SEED}"
  if [ ! -d "$SUBDIR" ]; then
    echo "⚠️  Missing subdir: $SUBDIR"
    continue
  fi

  echo "📁 Found: ID=$ID  SEED=$SEED  PATH=$SUBDIR"

  shopt -s nullglob
  for SAMPLE_DIR in "$SUBDIR"/seed-"$SEED"_sample-*; do
    SBASE=$(basename "$SAMPLE_DIR")
    if [[ "$SBASE" =~ ^seed-([0-9]+)_sample-([0-9]+)$ ]]; then
      Z="${BASH_REMATCH[2]}"
    else
      echo "⚠️  Skip: cannot parse sample index from $SBASE"
      continue
    fi

    INPUT_CIF="$SAMPLE_DIR/model.cif"
    OUTPUT_CIF="${DEST}/${ID}_${SEED}_${Z}.cif"

    if [ -f "$INPUT_CIF" ]; then
      echo "📄 Copying: $INPUT_CIF → $OUTPUT_CIF"
      cp -f "$INPUT_CIF" "$OUTPUT_CIF"
    else
      echo "⚠️  model.cif not found in: $SAMPLE_DIR"
    fi
  done
  shopt -u nullglob
done

echo "✅ Done. Renamed CIFs saved to: $DEST"
```

------

# Protocol 14: Batch Calculation of SAM–Arg Distances from CIF Files and Export to CSV

## 14.1 Objective

For each complex structure (CIF), calculate:

- d1: the distance from atom `C1` of ligand `LIG_E` on chain E to the nearest ARG(NH1/NH2) on chain C
- d2: the distance from atom `C1` of ligand `LIG_F` on chain F to the nearest ARG(NH1/NH2) on chain C

Also record:

- the PDB residue number (`resseq`) of the nearest ARG
- the sequential index of that ARG within chain C (chain index starting from 1)

------

## 14.2 Input and Output

- Input directory: current working directory `INPUT_DIR="."`  
  (you suggested running this inside `top50_cif_2nd`)
- Output CSV: `PRMT1_sam_arg_distances.csv`

------

## 14.3 Key Definitions (Exactly Corresponding to Your Script)

### SAM Targets (Ligands)

- chain E: `resname="LIG_E"`, atom `C1`
- chain F: `resname="LIG_F"`, atom `C1`

### Arg Nη Atoms

- only ARG residues on substrate chain `C` are considered
- the Nη atoms of ARG are defined as `NH1` or `NH2`

### Distance Definition

- For each SAM `C1` atom, compute the Euclidean distance to all ARG(NH1/NH2) atom coordinates on chain C, and take the minimum as d1/d2.

------

## 14.4 Execution Script (As-Is)

(The Python script you provided is already very complete, so the protocol here simply states how it is run.)

Inside the `top50_cif_2nd` directory, run:

```bash
python calc_sam_arg_distance.py
```

Output:

- `PRMT1_sam_arg_distances.csv`

------

# Protocol 15: Distance-Based Structure Scoring

## 15.1 Objective

For multiple structures corresponding to the same sequence group (different seeds / samples), apply cumulative penalties to obtain the final distance-based score for that sequence.

------

## 15.2 Input and Output

- Input: `PRMT1_sam_arg_distances.csv`
- Output: `distance_based_scores.csv`

------

## 15.3 Grouping Rule (Exactly Corresponding to the Script)

Filenames are of the form:

- `111_10_4.cif`

The script takes `Group = Filename.split("_")[0]`, i.e.,

- Group = `"111"`

Therefore:

- each Group contains multiple structure records (different seeds / samples)
- the initial score is 1.0
- each structure contributes a penalty depending on whether d1 and d2 fall within the acceptable range

------

## 15.4 Acceptable Distance Range and Penalty Rules (Exactly Corresponding to the Script)

Define the acceptable range as:

\[
2 \le d \le 5\ \text{Å}
\]

For each structure:

- if both d1 and d2 are within the range → penalty = 0
- if only one of them is within the range → penalty = 0.05
- if neither is within the range → penalty = 0.1
- if d1 or d2 is missing (`NaN`) → no penalty is applied (skip directly)

Penalties are accumulated across all structures within the same Group:

\[
\text{Score(Group)} = 1.0 - \sum \text{penalty}
\]

with a hard lower bound:

\[
\text{Score} \ge 0
\]

------

## 15.5 Execution Script (As-Is)

```bash
python distance_scoring.py
```

Output:

- `distance_based_scores.csv` (two columns: `Group, Score`)

# Protocol 16: Select Top ~15 by Distance Score → MD Evaluation → Choose Top 3 for In Vitro Assay

After completing AF3 complex prediction, SAM–Arg distance calculation, and distance-rule scoring, a small subset of candidates with the most reasonable structural and catalytic geometry is selected for molecular dynamics (MD) simulation to further evaluate:

- the dynamic stability of SAM/substrate recognition geometry
- the persistence of the relative conformations between key pocket residues and the substrate Arg
- the global stability and local flexibility of the dimer/complex

Finally, approximately **3 top-performing candidates** from the MD stage are selected for **in vitro assays** to validate catalytic function.
