# PROJECT MIURA

**Investigating Multi-Functional Origami-Based Deployable Structures for CubeSat Applications.**

![Status](https://img.shields.io/badge/status-concept%20study-orange) ![Baseline](https://img.shields.io/badge/baseline-R1%E2%80%B2-36C5E8) ![Optimised](https://img.shields.io/badge/optimised-R2%20(paper%20result)-F0B45A) ![Licence](https://img.shields.io/badge/code-MIT-blue)

![PROJECT MIURA home page](docs/screenshots/home.png)

> **Website:** https://project-miura-website.vercel.app/ serves the `main` branch. Version 2.0.0 (this README) is prepared on the branch `miura-2.0` and goes live when that branch is merged; see [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for what has and has not been verified on the live site. Deployment steps: [docs/DEPLOY_INSTRUCTIONS.md](docs/DEPLOY_INSTRUCTIONS.md).
> **Status:** concept study. Everything here is calculation, simulation and CAD geometry. Nothing has been built, tested, qualified or flown.

## 1. Introduction

PROJECT MIURA is an independent engineering study of a Miura-ori folded solar array for a 3U CubeSat (100 × 100 × 340.5 mm, up to 4 kg, 500 km sun-synchronous orbit). This repository is the website for the study together with the scripts that generate every number on it and, from version 2.0, a parametric CAD model of the array.

The site presents the work as a technical publication: equations that render, an interactive 3D model drawn from the CAD solids, charts that trace back to data files, and a plain statement of what is verified, what is a placeholder and what has not been done.

**Version 2.0 in one paragraph.** A search of the design space (2.1 million packed candidates) asked how much more area the array could hold than the baseline R1′ within the same envelope. With R1′'s hinge section the answer is very little (the best like-for-like physical area is +11.8% but its solar-active area is lower; the best active area is +2.8%). With a wider hinge gap and a steeper bevel, the selected design **R2** (7 × 9 facets of 18 × 27.5 mm, sector angle 70°) has +47.3% physical area and +39.2% solar-active area. That gain depends on a hinge section that has not been designed, and on a land tolerance of about 12 µm. The original R0 (63,670 mm²) cannot be stowed in 100 × 100 mm at all. See [docs/OPTIMISATION_REPORT.md](docs/OPTIMISATION_REPORT.md).

## 2. Research objectives

One array, three functions under investigation. They are objectives, not demonstrated capabilities.

| Function | Question | R1′ baseline | R2 (selected in 2.0, paper result) |
|---|---|---|---|
| Compact deployment | Can the array pack into 100 × 100 × 30 mm? | Yes on paper (99.70 × 99.08 × 23.92 mm), but the fit depends on a land dimension held to about 6 µm. | Yes on paper (97.20 × 96.70 × 25.86 mm) with about 12 µm of land headroom, and only with the revised hinge section. |
| Power regulation | Can folding regulate power? | Folding lowers average power (98% to 49% of flat); it works as a throttle, not a booster. | Same, and stronger: the stowed array lights 32% of what the flat one does, averaged over sun directions. |
| Orbital drag management | Can opening the array change lifetime? | About 10% at 500 km, small beside the effect of solar activity or attitude. | About 15% in the same model. Same caveats. |

## 3. Engineering problem

A flat Miura-ori sheet folds along one degree of freedom, but panels with thickness collide before it closes. The baseline R1′ (4 × 8 facets of 25 × 30 mm, sector angle 56°, 1 mm panels) uses a hinge gap, a short top-edge land and a back bevel to accommodate thickness. That limits the fold to 50.33° instead of 56°, and sets the stowed size. The study quantifies what that costs in area, power and drag, and where the model is still a guess. Version 2.0 asks whether a different array can hold more area in the same envelope, and what that would cost.

## 4. Miura-ori concept

Identical parallelogram facets (sides a and b, included angle α) are joined along two crease families. With fold angle θ, the cell dimensions are:

```
u = b cos θ     v = b sin θ     t = a cos α / cos θ     s = a √(1 − (cos α / cos θ)²)
x = i·s         y = j·u + t·(i mod 2)         z = v·(j mod 2)
```

The site's [Origami geometry](src/pages/Geometry.tsx) page derives the crease fold angles and shows the numerical check that confirms them.

## 5. Website features

- Twelve pages: Home, Engineering overview, Origami geometry, Thick-panel engineering, CAD development, Design optimisation and area improvement, Baseline vs optimised design, Power analysis, Orbital drag analysis, Structural analysis, Documentation, About.
- Master parameter table of 83 values (R1′ baseline, R2 and the optimisation), each tagged *requirement, calculated, assumption, placeholder* or *unverified*, with its source.
- A section titled *What This Study Does Not Demonstrate*, open issues, source disagreements and references.
- Equations rendered with KaTeX; charts with labelled axes, units, legends, tooltips, a data-table view and a JSON download for each.
- CAD downloads for R1′ and R2 (STEP, STL, GLB) and a first-issue drawing set. These are the four approved files only.
- Dark, restrained design with keyboard support, skip link, reduced-motion handling and a mobile layout.

| Viewer, R2 stowed | Baseline vs optimised | Pareto set |
|---|---|---|
| ![](docs/screenshots/viewer-stowed.png) | ![](docs/screenshots/viewer-compare.png) | ![](docs/screenshots/chart-pareto.png) |

## 6. Interactive 3D viewer

Built with React Three Fiber. Since 2.0 the panels are the **CAD facet solids** (GLB files exported from the CadQuery model), placed by the same kinematics as the analysis; the browser positions match the CAD poses to about 10⁻¹⁵ (`npm run check:cad`). If the model files cannot load, the viewer draws the same solids from equations and says so; with no WebGL it shows a fixed render and a side profile.

- Design selector: R1′ baseline, R2 optimised, candidates A and C, and R0 (which carries a warning that it does not fit).
- Rotate, zoom, pan; reset camera; keyboard orbit (arrow keys), zoom (+/−) and reset (R).
- Fold states taken from the CAD: stowed, partial (2/3 of the stow angle), intermediate (1/3) and deployed (0°); a fold slider that stops at the thick-panel limit; a sweep animation (off when the system asks for reduced motion).
- Live readouts: facets, bounding dimensions, physical, projected, solar-active and effective illuminated area, and the hinge section.
- Toggles: envelope outline, dimensions, hinge axes, mounting plate and CubeSat body (both reference geometry only).
- **Thick panels (CAD)** mode never exceeds the limit (R1′ 50.33°, R2 65.19°). **Idealised surface** mode shows the zero-thickness geometry up to α − 0.1°, turns amber above the limit and says so.
- A separate view on the *Baseline vs optimised design* page folds R1′ and R2 side by side with one control.

![Idealised surface above the thick-panel limit](docs/screenshots/viewer-idealised-beyond-limit.png)

## 6a. CAD

`cad/` builds the model from a parameter set with CadQuery (OpenCascade): `python3 build_all.py R1p R2` writes STEP, STL and GLB for four fold states each, plus a verification record (volume against the analysis, interference at each state and just above the limit). **The editable source is the Python script; there is no GUI-native project file.** Hinge pins are markers, not hardware. The drawing set is a first issue without tolerances. Details and limits: [cad/README.md](cad/README.md).

## 7. Technology stack

React 18, TypeScript (strict), Vite 6, Tailwind CSS 4, Three.js with React Three Fiber and drei, Recharts, KaTeX, React Router. Fonts: Space Grotesk, IBM Plex Sans, IBM Plex Mono (self-hosted through Fontsource). Data pipeline: Python (NumPy, SciPy, Shapely, Matplotlib, pymsis). CAD: CadQuery and trimesh. Tests: Playwright (system Chrome) and axe-core.

## 8. Repository structure

```
src/            site source: pages, components, viewer, charts, geometry core, data
cad/            parametric CAD (CadQuery), verification records, drawings, the four approved downloads in release/
public/         static files: favicon, social preview, downloadable datasets (public/data), viewer models (public/models), fixed renders (public/img/viewer)
data-pipeline/  Python scripts that generate the datasets (run_all.sh), with requirements.txt
scripts/        geometry and data checks, post-build step, social-preview generator, data sync
tests/          end-to-end, performance and screenshot scripts
docs/           status, audit report, methodology, hosting, deployment, maintenance, release files
.github/        CI workflow and an optional GitHub Pages deployment workflow
```

## 9. Installation

Requires Node.js 20 or newer. Python 3.11 or newer is only needed to regenerate data.

```bash
git clone <repository-url> project-miura-website
cd project-miura-website
npm ci
```

## 10. Local development

```bash
npm run dev            # http://localhost:5173
npm run check:geometry # TypeScript geometry against the Python datasets (236 values)
npm run check:cad      # browser kinematics and thick-panel limit against the CAD poses and verification records (69 checks)
npm run check:data     # data copies identical, headline numbers consistent, statuses valid
```

## 11. Production build

```bash
npm run build          # type-check, bundle, write dist/404.html (SPA fallback)
npm run preview        # serve dist/ locally
npm test                                   # geometry and data checks
CHROME_PATH=/path/to/chrome npm run test:e2e   # browser, viewer, link and accessibility checks on the build
```

For a sub-path host such as GitHub Pages project pages: `BASE_PATH=/project-miura-website/ npm run build`.

## 12. Deployment

Recommended host: **Vercel** (works with a private repository, zero-config for Vite, automatic deploys from `main`). Alternatives and the reasoning are in [docs/HOSTING_EVALUATION.md](docs/HOSTING_EVALUATION.md); click-by-click steps are in [docs/DEPLOY_INSTRUCTIONS.md](docs/DEPLOY_INSTRUCTIONS.md). `vercel.json`, `netlify.toml` and `.github/workflows/deploy-pages.yml` are included.

## 13. Data and methodology

All figures on the site come from JSON files in `public/data`, generated by `data-pipeline/`. `data-pipeline/run_all.sh` regenerates them (`WITH_CAD=1` adds the CAD rebuild). A clean re-run of the R1′ part reproduced the committed files exactly for 1.0.0; PROJECT_STATUS records whether the 2.0 part has been re-run and compared. See [docs/METHODOLOGY.md](docs/METHODOLOGY.md) for the equations and checks, [docs/PARAMETERS.md](docs/PARAMETERS.md) for the parameter table, and [docs/AUDIT_REPORT_R1.md](docs/AUDIT_REPORT_R1.md) for the engineering audit, [docs/OPTIMISATION_REPORT.md](docs/OPTIMISATION_REPORT.md) for the 2.0 design search, and [docs/BASELINE_RECONSTRUCTION.md](docs/BASELINE_RECONSTRUCTION.md) for how the baselines were rebuilt. `fea_r0.json` holds the earlier R0 finite-element results and is not regenerated; it is labelled R0 wherever it appears.

## 14. Limitations

The honest list is on the site under *What This Study Does Not Demonstrate*. In short: the CAD is panels and hinge-axis markers only (no hinge hardware, mechanism, release or actuator), and its editable source is a Python script, not a GUI project file; there is no prototype and no structural (finite-element) analysis of R1′ or R2; R2's gain depends on a hinge section that has not been designed; the thick-panel section values, hinge mass, release mass, cell efficiency and temperature and ageing factors are placeholders or unverified; R1′ reaches 33% and R2 49% of the 60,000 mm² target; the fit into the envelope is sensitive to a land tolerance of microns; the deployment path is undefined; the drawings are a first issue without tolerances; and the work has not been independently reviewed. See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## 15. References

1. Zirbel et al., *Accommodating thickness in origami-based deployable arrays*, J. Mech. Des. 135(11):111005, 2013. doi:10.1115/1.4025372
2. Tachi, *Rigid-foldable thick origami*, Origami⁵, pp. 253–264, 2011.
3. Schenk & Guest, *Geometry of Miura-folded metamaterials*, PNAS 110(9):3276–3281, 2013. doi:10.1073/pnas.1217998110
4. Edmondson, Lang, Magleby, Howell, *An offset panel technique for thick rigidly foldable origami*, ASME IDETC 2014, DETC2014-35606. doi:10.1115/DETC2014-35606
5. Chen, Peng, You, *Origami of thick panels*, Science 349(6246):396–400, 2015. doi:10.1126/science.aab2870

Bibliographic details were checked; full texts were not read.

## 16. Website URL

https://project-miura-website.vercel.app/ (from `main`). Whether the live site shows version 2.0.0 is recorded in [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md), which is updated only after the live address has been opened and checked.

## 17. Screenshots

| Home | Mobile | Rows × columns heat table |
|---|---|---|
| ![](docs/screenshots/home.png) | ![](docs/screenshots/home-mobile.png) | ![](docs/screenshots/optimisation-config-table.png) |

| Viewer, intermediate | Viewer, deployed | Drag lifetime |
|---|---|---|
| ![](docs/screenshots/viewer-intermediate.png) | ![](docs/screenshots/viewer-deployed.png) | ![](docs/screenshots/chart-drag-lifetime.png) |

Regenerate with `npm run build && npm run screenshots`.

## 18. Licence

Code: MIT ([LICENSE](LICENSE)). Text, figures and data: no licence chosen yet (all rights reserved); CC BY 4.0 is proposed in the release checklist, pending the owner's approval.
