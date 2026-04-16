# Round 2 Design Strategy Optimization (Second-Round Computational Design Strategy)

---

## 1. Design Background and Motivation for Optimization

In the Round 1 design workflow, we used:

- HHblits to construct a broad homologous-sequence MSA
- Top 50% conserved positions as fixed residues
- SAH / Arg-proximal positions as fixed residues
- ProteinMPNN design based on a dimer structure

Although a large number of candidate sequences were generated and filtered through multiple stages including language-model scoring, AF3 structure prediction, and distance-based screening, the experimental validation did not yield the expected enhancement in catalytic activity.

After analyzing the possible causes, we concluded that Round 1 may have suffered from the following limitations:

1. **The MSA sequence source was too broad** (HHblits may introduce distant non-PRMT sequences)
2. **The 50% conservation threshold was too loose**
3. **Dimer-interface and higher-order assembly stability were not sufficiently constrained**
4. **The input structure was only a dimer and did not reflect the true oligomeric state**
5. **Interface-contact information was not incorporated into the fixed-residue strategy**

Therefore, in Round 2, the core constraint strategy was systematically upgraded.

---

# Round 2: Improved Design Workflow

---

# 2.1 Step 1: Revised MSA Construction Strategy — Use Only PRMT Family Sequences

---

## 2.1.1 Problem with the Original Strategy

In Round 1, HHblits was used to automatically retrieve broadly homologous sequences, which may have included:

- non-PRMT domain fragments
- distantly related proteins
- low-quality sequences
- interference from non-catalytic conserved domains

This could lead to:

- conservation statistics being diluted by noise
- weakening of catalytic core positions and PRMT-specific features

---

## 2.1.2 New Strategy in Round 2

Only **PRMT family sequences** were used to construct the MSA, including sequences from:

- annotated PRMT family entries in UniProt
- sequences annotated as PRMT1 / PRMT family in NCBI
- PRMT homologs from different species (mammals, fish, insects, fungi, etc.)

Explicit screening criteria:

- sequence name contains PRMT
- sequence length is close to PRMT1
- contains a complete methyltransferase catalytic domain

A PRMT-specific MSA was then constructed to avoid introducing non-PRMT family members.

---

## 2.1.3 Conservation Calculation

The same script logic as in Round 1 was retained:

- human PRMT1 as the reference
- remove gap-aligned positions
- count amino acid frequencies column by column
- calculate a conservation score

---

# 2.2 Step 2: Raise the Conservation Threshold from Top 50% to Top 90%

---

## 2.2.1 Round 1

- Fixed the Top 50% most conserved positions
- Condition: `most_common_aa == human_aa`

---

## 2.2.2 Improvement in Round 2

This was changed to:

Top 90% conserved positions

That is:

- rank all positions by conservation score
- select the top 90% most conserved positions
- retain only those consistent with human PRMT1

This means:

- only the least conserved ~10% of positions are allowed to vary during design
- the design space is significantly reduced
- core family structural features are much more strongly protected

---

# 2.3 Step 3: New Structural Constraint — Dimer–Dimer Interface Contacts (RING)

---

## 2.3.1 Why This Was Introduced

In Round 1, only the following were fixed:

- positions near the catalytic pocket

However, the following were not considered:

- dimer interfaces
- higher-order assembly interfaces

PRMT1 may adopt higher-order assemblies in both crystal structures and biological states.

---

## 2.3.2 Structural Analysis Tool: RING

RING (Residue Interaction Network Generator) was used to analyze:

- dimer–dimer intercontacts
- interfacial salt bridges
- hydrogen bonds
- hydrophobic contacts
- π–π stacking
- electrostatic interactions

---

## 2.3.3 Fixed-Residue Strategy

The following positions were added to the fixed set:

- all residues participating in the dimer–dimer interface
- key interface residues involved in stabilizing dimer assembly
- high-betweenness / high-centrality residues (if network analysis was applied)

Thus:

**Fixed Positions = Top90 Conservation ∪ Interface Residues ∪ SAH/Arg Contacts**

---

# 2.4 Step 4: Retain SAH–Arg Contact Positions (Catalytic Core)

As in Round 1, the following were retained:

- SAH-proximal residues
- substrate Arg-proximal residues
- backbone cutoff: 6 Å / side-chain cutoff: 5 Å

In this round, however, these were combined with stricter conservation and interface constraints.

---

# 2.5 Step 5: Upgrade the Input Structure — Use a 6-mer Instead of a Dimer

---

## 2.5.1 Round 1 Structure

- A dimer structure was used as the ProteinMPNN input
- Only a single chain was designed

---

## 2.5.2 Improvement in Round 2

The following was used:

**PRMT1 6-mer structure**

as the design input structure.

---

## 2.5.3 Motivation for This Change

- the 6-mer is closer to the true oligomeric state
- captures inter-dimer interactions
- prevents designs that disrupt higher-order assembly stability
- more comprehensively protects structural symmetry

---

## 2.5.4 ProteinMPNN Design Strategy

- Input: 6-mer structure
- Only one chain (e.g., chain C) is specified for design
- All other chains serve as structural constraints
- The fixed-residue set consists of:

```text
Top90_conservation
+ Dimer-dimer_interface
+ SAH_contact
+ ARG_contact
```

---

# 2.6 Overall Shift in Design Philosophy from Round 1 to Round 2

| Round 1 | Round 2 |
| --- | --- |
| Broad HHblits homologs | PRMT family-specific sequences |
| Top 50% | Top 90% |
| Catalytic-pocket constraints only | Added interface contact network |
| Dimer input | 6-mer input |
| Larger mutation space | Very small mutation space |
| More exploratory | More refinement-oriented |

---

# 3. Features of the Round 2 Design Space

In Round 2, mutational positions were restricted to:

- non-conserved positions
- non-interface positions
- non-catalytic-pocket positions

This makes the design process:

- more precise
- more stable
- lower risk
- more likely to preserve native catalytic geometry
