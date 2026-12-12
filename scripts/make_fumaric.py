"""Regenerate with uv run scripts/make_fumaric.py, then run fetch_molecules.py."""
# /// script
# dependencies = ["rdkit==2026.9.3"]
# ///
from pathlib import Path
from rdkit import Chem
from rdkit.Chem import AllChem, rdMolTransforms

# PubChem CID 444972, isomeric SMILES (2026-12-12). Do not use the cis 3D download.
mol = Chem.AddHs(Chem.MolFromSmiles(r"C(=C/C(=O)O)\C(=O)O"))
mol.SetProp("_Name", "444972")
params = AllChem.ETKDGv3()
params.randomSeed = 42
if AllChem.EmbedMolecule(mol, params) != 0 or AllChem.MMFFOptimizeMolecule(mol) != 0:
    raise RuntimeError("Failed to generate an optimized conformer")
chain = mol.GetSubstructMatch(Chem.MolFromSmarts("C-C=C-C"))
angle = rdMolTransforms.GetDihedralDeg(mol.GetConformer(), *chain)
if abs(angle) < 175:
    raise ValueError(f"Expected trans geometry, got {angle}")
print(f"C-C=C-C: {angle:.3f} degrees")
out = Path(__file__).resolve().parents[1] / "public/data/fumaric-acid.sdf"
with Chem.SDWriter(str(out)) as writer:
    writer.write(mol)
