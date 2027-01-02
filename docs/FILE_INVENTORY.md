# PROJECT MIURA: file inventory

Compiled 2026-12-30. Original files were not modified; working copies and generated data live in `miura_master/`.

| Filename | Contents | Part | Type | Public release | Needs | Website section |
|---|---|---|---|---|---|---|
| Origami_array_weeks_1_2_notes.docx | Terms, crease patterns, literature, parametric sheet, power/drag/decay/stability notes (R0 numbers) | Weeks 1-2 | calculations + presentation | Not as is | Verify/annotate: packing 0.85, 20 W, decay table and 40% claim are superseded (workflow errata) | Documentation (archive), Geometry |
| Origami_array_weeks_3_4_notes.docx | Thick-panel vertex model, interference scan, 4x4 array, stress test, envelope decision (R0) | Weeks 3-4 | calculations | Not as is | Superseded limit 46.8 deg; errata in correction workflow | Thick-panel engineering |
| Origami_array_week_5_plan.docx | Animation plan | Week 5 | presentation | Yes after review | Draft only | CAD development (history) |
| Part2_AB_numbers_and_concepts.docx | Numbers, comparisons, frequency, latching, headline table (R0) | Part 2 A-B | calculations | Not as is | Packing, power, drag comparisons superseded | Documentation |
| Part2_C_structural_analysis.docx | FEA static/modal/random, limits (R0 geometry) | Part 2 C | simulation results | With caveats | Bonded-strip hinge; R0 geometry; mesh not converged for stress | Structural analysis |
| Part2_D_writeup.docx / _RevB.docx | Summary write-up, BOM, cost, CDS check, literature (Rev A / Rev B for R0) | Part 2 D | presentation | Rev B only | Rev B written for R0, not R1' | Documentation |
| Miura_array_sheet.xlsx / _RevB.xlsx | Parametric workbook: geometry, power, drag, BOM, cost, thick-model (Rev B adds land, packing, travel, log tabs) | Weeks 2-4, Part 2 | calculations | No (internal) | Rev B is for R0; R1' values come from miura_master/02_data | Parameter table (derived) |
| Origami_array_drawings_RevA/B/C.pdf | Four A3 concept drawings, NOT FOR MANUFACTURE (R0) | Part 2 D | presentation | Rev C after review | R0 geometry; no R1' sheet yet | CAD development |
| Miura_crease_pattern_print.pdf | Crease pattern for a paper model | Week 1 | presentation | Yes | Pattern is the R0 pattern | Geometry |
| Miura_array_draft_480p_12fps.mp4 + theta_time_table_12fps.csv | Draft animation of R0 array (480p) | Week 5 | presentation | Draft only | Final 1080p render not done; R0 geometry | CAD development |
| week5_blender_files.zip, thick_array_poses_stl.zip | Blender scene and STL poses (R0) | Week 5 | 3D models (generated) | Not needed | Generated from calculation model, not CAD | - |
| analysis_scripts.zip (miura.py, thick.py, sim.py, ...) | Weeks 1-5 geometry, thick-panel, power, drag scripts | Weeks 1-5 | code | Yes after review | Hard-coded paths | Repository (methodology) |
| fea_scripts_and_results.zip | FE scripts, meshes, results (R0) | Part 2 C | code + simulation | Scripts yes; meshes large | R0 geometry only | Structural analysis |
| Technical_audit_report.docx | Independent audit, error register E-01..E-30 | Audit | report | Yes after approval | Land-cost statement corrected in workflow errata AE-1 | Documentation |
| audit_scripts_and_results.zip | Audit scripts and results | Audit | code + data | Yes after review | - | Repository |
| Correction_workflow_RevB.docx | Per-issue corrections, record, errata | Correction | report | Yes after approval | R0 baseline; R1' decision recorded here | Documentation |
| correction_scripts_and_results.zip | corr_*.py and json | Correction | code + data | Yes after review | Absolute paths | Repository |
| Origami_CubeSat_project_package.zip | Packaged project | All | package | No (duplicates) | - | - |
| CAD model (STEP/IGES/native) | NOT FOUND among the hand-over files (as of 1.0.0). Since 2.0 the repository builds its own CAD; see the version 2.0 table below. | CAD | - | - | - | CAD development |
| Python notebooks (.ipynb) | NOT FOUND. Only scripts (.py). | - | - | - | - | - |
| Two existing GitHub repositories | NOT AVAILABLE in this session; untouched. | - | - | - | Attach if you want contents used | - |
| Literature PDFs | NOT FOUND locally; bibliographic data checked via web search (abstract level). | Literature | - | - | Full-text reading not done | References |

## Disagreements between files and with the brief

| Item | Brief / earlier file | Other source | Resolution |
|---|---|---|---|
| Al panel mass | Brief: about 344 g (FR4 236 g) | Project bevel-and-gap model, R0: 250.7 g panels | 344 g and 236 g are solid 2 mm slabs of 63,670 mm2 with no bevel or gap (63,670 x 2 x 2.70 and x 1.85). The bevelled model is the one used. |
| Fold limit | Rev A: 46.8 deg | Rev B R0: 46.2 deg; R1': 50.33 deg | Different models/designs; Rev A had no land. R1' value is the one published. |
| Stowed height | 14.2, 14.58, 16.58 mm (E-18) | Rev B | Single definition: kinematic height, hardware allowance shown separately. |
| Stowed volume | 614 cm3 vs 640 cm3 (E-25) | Rev B 652 cm3 (R0) | Superseded; R1' pack is 99.70 x 99.08 x 22.92 mm. |
| Mass | 389 g (Rev A) | 397.5 g (Rev B R0 model), 396.6 g (workbook) | 1 g unreconciled for R0; R1' uses the independent model (145.1 g with cells and wiring). |
| Power | 20.0 W derated (Rev A) | 15.6 W (R0 Rev B); R1' 4.7 W | Packing factor 0.85 was unsupported. |
| Initial area target | 60,000 mm2 | R1' 19,897 mm2 | Shortfall (33 %) is disclosed as a result, not hidden. |


## Version 2.0 additions (branch `miura-2.0`)

| Path | Contents | Type | Published | Notes |
|---|---|---|---|---|
| `cad/miura_cad.py`, `build_all.py`, `drawings.py`, `make_release.py` | Parametric CAD source and build scripts (CadQuery) | code | in the repository | The editable source; no GUI-native file exists |
| `cad/verification/*.json` | CAD-against-analysis checks, five designs | data | in the repository | Read by `npm run check:cad` |
| `cad/drawings/` | First-issue drawing sheets (PDF, SVG) | drawings | in the repository | No tolerances; not for manufacture |
| `cad/release/*.zip`, `*.pdf` | The four approved downloads: STEP, STL, GLB zips for R1′ and R2, and the drawing PDF | 3D models, drawings | **website downloads (need owner approval before the live site carries them)** | About 7 MB in total |
| `cad/step/`, `cad/stl/`, `cad/glb/` | Working output for five designs | 3D models | no (git-ignored, rebuildable) | About 75 MB |
| `public/models/` | Model descriptors and facet GLBs read by the viewer | 3D models | served as site assets | About 112 kB |
| `public/img/viewer/` | Four fixed renders for browsers without WebGL | images | served as site assets | About 120 kB |
| `data-pipeline/v2_*.py` | Design search, shortlist checks, performance, export, master rows, CAD summary | code | in the repository | Outputs in git-ignored `out/`; site copies in `public/data` |
| `public/data/site_designs.json`, `site_perf.json`, `site_optimisation.json`, `site_cad.json` | Data for the 2.0 pages | data | site downloads | `site_optimisation.json` is 651 kB and loads only on the pages that need it |
| `tests/fixtures/poses_*.json` | CAD pose fixtures for the kinematics check | data | in the repository | |
| `docs/OPTIMISATION_REPORT.md`, `BASELINE_RECONSTRUCTION.md`, `RELEASE_NOTES_v2.0.0.md` | 2.0 write-up | documents | in the repository | |

Files that were **not** added: the owner's two research repositories were not touched, and no file from them is referenced.
