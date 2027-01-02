# PROJECT MIURA: parametric CAD

This folder builds the CAD for the Miura-ori solar array from a parameter set. It covers two designs that are published as downloads, plus three that are kept for the website viewer and for checking.

| Key | What it is | Published download |
|---|---|---|
| `R1p` | R1′, the baseline the website was built around (32 facets, 25 × 30 mm, α 56°) | yes |
| `R2` | the selected design (63 facets, 18 × 27.5 mm, α 70°, revised hinge section) | yes |
| `RA`, `RC` | shortlist candidates A and C | no (viewer and checks only) |
| `R0` | the original 60 × 20 mm, 8 × 8 design; it does not fit the envelope | no (viewer and checks only) |

## What this is, and is not

- **The editable source is `miura_cad.py`.** It is a CadQuery (OpenCascade) script. You change the parameter dictionary and rebuild. There is no FreeCAD, SolidWorks, Fusion or Onshape project file. STEP is the file to open in those programs.
- **Every panel is a rigid thick panel.** Each facet has a top face inset by half the gap on every edge, a vertical land, then a bevel down to the back face. Hinge axes lie on the top-face plane in the middle of the gap.
- **Hinge pins are markers.** They show where the hinge axes are. No hinge hardware, pin, knuckle, spring, release or actuator is modelled or designed.
- **Each fold state is a separate, rigid pose.** There are four per design: stowed, partial (2/3 of the stow angle), intermediate (1/3) and deployed (0°). The CAD does not contain a mechanism or a deployment path. In the deployed-side states the wing is expanded about the pack centre for display; its root attachment is not designed.
- **Panel mass is computed from volume.** It uses aluminium 6061 at 2.70 g/cm³, which is a project assumption, not a supplier figure.
- **The drawings are a first issue.** They carry no tolerances, no material call-out and no surface finish, and are marked not for manufacture.
- **No FEA, prototype, vibration or thermal test exists for this geometry.**

## Files

| Path | Contents | In git |
|---|---|---|
| `miura_cad.py` | Parametric model: kinematics, thick-panel facet solid, assembly, hinge markers | yes |
| `build_all.py` | Builds STEP, STL, GLB, the website model files and the verification records | yes |
| `drawings.py` | Crease-pattern, stowed-arrangement and hinge-section drawings (PDF and SVG) | yes |
| `make_release.py` | Packs the four approved downloads into `release/` | yes |
| `verification/*.json` | CAD-against-Python checks for every design | yes |
| `drawings/` | Drawing PDF and SVG sheets | yes |
| `release/` | The four files the website publishes | yes |
| `step/`, `stl/`, `glb/` | Working output (about 75 MB in total) | no, rebuild with `build_all.py` |

The website viewer loads `public/models/<key>.json` and `public/models/<key>_facet_t{0,1}.glb`, written by `build_all.py`, and `tests/fixtures/poses_<key>.json`, used by `npm run check:cad`.

## Rebuild

Requirements: Python 3.13, `cadquery` (tested with 2.8.0, which brings OpenCascade through `cadquery-ocp`), `trimesh`, `numpy`, `scipy`, `matplotlib`. `pip install -r data-pipeline/requirements.txt` installs them.

1. `cd cad`
2. `python3 build_all.py R1p R2 RA RC R0` builds everything (a few minutes; RA took 27 s on its own). Give fewer keys to build fewer designs. It reads parameters from `data-pipeline/out/v2_candidates.json` if present, otherwise from `public/data/site_designs.json`.
3. `python3 drawings.py` writes the drawing set to `drawings/`.
4. `python3 make_release.py` writes the four downloads to `release/`.
5. From the repository root, `npm test` checks that the browser kinematics match the CAD poses, that CAD volume matches the analytic panel volume, and that the numbers on the website match the data files.

To try another design, add an entry to the candidate list (or change `public/data/site_designs.json`), run step 2 for that key, and read `verification/<key>.json`. A design that the closed-form check (`limit_check`) marks as overlapping below its limit should not be used.

## What the build checks

For each design `build_all.py` writes a record in `verification/` with:

- facet count against rows × columns;
- CAD panel volume and top-face area against the Python model (all within 0.002 %);
- solid-to-solid interference at each fold state, and at 0.05° below and 0.30° above the thick-panel limit;
- the bounding box of the panel solids at each state against the 100 × 100 × 30 mm envelope.

What these checks do not cover: pin-to-panel contact, hinge hardware, manufacturing tolerance (beyond the land headroom stated on the website), and anything dynamic.

## Download policy

Only the four files in `release/` are published. Any change to that list must be made in `scripts/sync-cad.mjs`, `scripts/check-data.mjs`, `tests/e2e.mjs` and the Documentation page, and needs the project owner's approval. The STEP, STL and GLB working folders are not committed because they can be rebuilt and are large; if they are ever wanted in git, use GitHub release assets rather than the repository.
