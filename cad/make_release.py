"""Assemble the approved public download set from the CAD build output.

Only these four files are published by the website (scripts/sync-cad.mjs copies exactly this list to public/cad/):
    miura_cad_step_R1p_R2.zip   STEP, four fold states each for R1' and R2
    miura_cad_stl_R1p_R2.zip    STL, same states
    miura_cad_glb_R1p_R2.zip    GLB, same states
    miura_drawings_R1p_R2.pdf   first-issue drawing set (from drawings.py)
Candidates A, C and the R0 reference are kept in step/ stl/ glb/ for the website viewer and for checking, and are not part of the download set.

Usage:  python3 make_release.py        (run build_all.py R1p R2 and drawings.py first)"""
import os, sys, shutil, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
DESIGNS = ['R1p', 'R2']; STATES = ['stowed', 'partial', 'intermediate', 'deployed']
os.makedirs('release', exist_ok=True)
for kind in ('step', 'stl', 'glb'):
    names = [f'{d}_{s}.{kind}' for d in DESIGNS for s in STATES]
    missing = [n for n in names if not os.path.exists(os.path.join(kind, n))]
    if missing: sys.exit(f'missing {kind} files (run build_all.py first): {missing}')
    out = f'release/miura_cad_{kind}_R1p_R2.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for n in names: z.write(os.path.join(kind, n), n)
    print(f'{out}  {os.path.getsize(out) / 1e6:.2f} MB  ({len(names)} files)')
pdf = 'drawings/miura_drawings_R1p_R2.pdf'
if not os.path.exists(pdf): sys.exit('missing drawings PDF (run drawings.py first)')
shutil.copyfile(pdf, 'release/miura_drawings_R1p_R2.pdf'); print(f'release/miura_drawings_R1p_R2.pdf  {os.path.getsize(pdf) / 1e3:.0f} kB')
