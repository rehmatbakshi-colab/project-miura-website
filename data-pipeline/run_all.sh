#!/usr/bin/env bash
# Regenerates every dataset in data-pipeline/out/. Run from anywhere. Needs Python 3.11+ and requirements.txt.
#
#   ./run_all.sh            R1' (version 1.0.0) datasets, then the 2.0 design study without the CAD step
#   WITH_CAD=1 ./run_all.sh also rebuilds the CAD (needs cadquery, a few minutes) and the CAD-dependent datasets
#
# Order matters. Part 1: geometry -> power -> drag -> master (the master table reads the other outputs).
# Part 2 (2.0): sweep -> select -> perf -> export -> [CAD] -> export again (adds the CAD verification) -> master rows -> CAD summary.
# v2_params reads public/data/master_parameters.json, which `npm run data:sync` writes from out/; it is idempotent.
set -euo pipefail
cd "$(dirname "$0")"

# ---- Part 1: R1' baseline (version 1.0.0)
python3 build_geometry.py
python3 build_power.py
python3 build_drag.py    # slowest step of part 1 (atmosphere profiles, 300-direction tumbling areas, decay integrations)
python3 build_master.py

# ---- Part 2: version 2.0 design study
python3 v2_sweep.py      # about 2 million candidate rows; writes v2_sweep.json, v2_pareto.json, v2_relax.json
python3 v2_select.py     # named candidates, 3-D interference scan, hinge hardware check, land headroom
python3 v2_perf.py       # solar with self-shading, projected area, drag lifetime, structural scaling for the candidates
python3 v2_export.py     # site_designs.json, site_optimisation.json, site_perf.json

if [ "${WITH_CAD:-0}" = "1" ]; then
  (cd ../cad && python3 build_all.py R1p R2 RA RC R0 && python3 drawings.py && python3 make_release.py)
  python3 v2_export.py   # again, so that the designs carry the CAD verification records
  python3 v2_params.py   # R2 and optimisation rows appended to the master table
  python3 v2_cadsummary.py
else
  python3 v2_params.py
  echo "CAD step skipped (set WITH_CAD=1 to rebuild the CAD and site_cad.json)"
fi
echo "done: $(ls out/*.json | wc -l) JSON files in data-pipeline/out/. Now run: npm run data:sync"
