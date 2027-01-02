"""Summarises cad/verification/*.json and the CAD release files into out/site_cad.json for the CAD page. Run after cad/build_all.py."""
import json, os, glob
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
out = dict(designs={}, release={})
for f in sorted(glob.glob(f'{ROOT}/cad/verification/*.json')):
    v = json.load(open(f)); k = v['design']
    out['designs'][k] = dict(
        states={s: dict(theta=e['theta'], solid_bbox=e['solid_bbox'], kinematic_extent=e['kinematic_extent'], fits_100x100x30_solid_bbox=e['fits_100x100x30_solid_bbox'], interference_mm3=(e.get('interference') or {}).get('max_common_volume_mm3'), pairs_tested=(e.get('interference') or {}).get('pairs_tested')) for s, e in v['states'].items()},
        limit_check={a: dict(theta=b['theta'], overlap_mm3=b['max_common_volume_mm3']) for a, b in v['limit_check'].items()},
        cad_vs_python=v['cad_vs_python'])
for f in sorted(glob.glob(f'{ROOT}/cad/release/*.zip')): out['release'][os.path.basename(f)] = os.path.getsize(f)
json.dump(out, open(f'{ROOT}/data-pipeline/out/site_cad.json', 'w'), indent=1); print('site_cad.json', list(out['designs']), out['release'])
