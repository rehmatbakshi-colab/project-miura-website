#!/usr/bin/env bash
# Regenerates every dataset in data-pipeline/out/ for the R1' baseline. Run from anywhere. Needs Python 3.11+ and requirements.txt.
# Order matters: geometry -> power -> drag -> master (the master table reads the other outputs).
set -euo pipefail
cd "$(dirname "$0")"
python3 build_geometry.py
python3 build_power.py
python3 build_drag.py    # slowest step (atmosphere profiles, 300-direction tumbling areas, decay integrations)
python3 build_master.py
echo "done: $(ls out/*.json | wc -l) JSON files in data-pipeline/out/"
