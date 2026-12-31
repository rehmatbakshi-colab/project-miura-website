# PROJECT MIURA

**Investigating Multi-Functional Origami-Based Deployable Structures for CubeSat Applications.**

![Status](https://img.shields.io/badge/status-concept%20study-orange) ![Baseline](https://img.shields.io/badge/baseline-R1%E2%80%B2-36C5E8) ![Licence](https://img.shields.io/badge/code-MIT-blue)

![PROJECT MIURA home page](docs/screenshots/home.png)

> **Website:** (https://project-miura-website.vercel.app/) This README will carry the live URL once a deployment has succeeded and been checked. See [docs/DEPLOY_INSTRUCTIONS.md](docs/DEPLOY_INSTRUCTIONS.md).
> **Status:** concept study. Everything here is calculation and simulation. Nothing has been built, tested, qualified or flown.

## 1. Introduction

PROJECT MIURA is an independent engineering study of a Miura-ori folded solar array for a 3U CubeSat (100 × 100 × 340.5 mm, up to 4 kg, 500 km sun-synchronous orbit). This repository is the public website for the study together with the scripts that generate every number on it.

The site presents the work as a technical publication: equations that render, an interactive 3D model, charts that trace back to data files, and a plain statement of what is verified, what is a placeholder and what has not been done.

## 2. Research objectives

One array, three functions under investigation. They are objectives, not demonstrated capabilities.

| Function | Question | Current answer (R1′) |
|---|---|---|
| Compact deployment | Can the array pack into 100 × 100 × 30 mm? | Yes on paper (99.70 × 99.08 × 23.92 mm), but the fit depends on a land dimension held to about 6 µm. |
| Power regulation | Can folding regulate power? | Folding lowers average power (98% to 49% of flat); it works as a throttle, not a booster. |
| Orbital drag management | Can opening the array change lifetime? | About 10% at 500 km, small beside the effect of solar activity or attitude. |

## 3. Engineering problem

A flat Miura-ori sheet folds along one degree of freedom, but panels with thickness collide before it closes. The baseline R1′ (4 × 8 facets of 25 × 30 mm, sector angle 56°, 1 mm panels) uses a hinge gap, a short top-edge land and a back bevel to accommodate thickness. That limits the fold to 50.33° instead of 56°, and sets the stowed size. The study quantifies what that costs in area, power and drag, and where the model is still a guess.

## 4. Miura-ori concept

Identical parallelogram facets (sides a and b, included angle α) are joined along two crease families. With fold angle θ, the cell dimensions are:

```
u = b cos θ     v = b sin θ     t = a cos α / cos θ     s = a √(1 − (cos α / cos θ)²)
x = i·s         y = j·u + t·(i mod 2)         z = v·(j mod 2)
```

The site's [Origami geometry](src/pages/Geometry.tsx) page derives the crease fold angles and shows the numerical check that confirms them.

## 5. Website features

- Ten pages: Home, Engineering overview, Origami geometry, Thick-panel engineering, CAD development, Power analysis, Orbital drag analysis, Structural analysis, Documentation, About.
- Master parameter table of 49 values, each tagged *requirement, calculated, assumption, placeholder* or *unverified*, with its source.
- A section titled *What This Study Does Not Demonstrate*, open issues, source disagreements and references.
- Equations rendered with KaTeX; charts with labelled axes, units, legends, tooltips, a data-table view and a JSON download for each.
- Dark, restrained design with keyboard support, skip link, reduced-motion handling and a mobile layout.

| Viewer, stowed | Thick-panel section | Hemisphere power |
|---|---|---|
| ![](docs/screenshots/viewer-stowed.png) | ![](docs/screenshots/thick-panel-section.png) | ![](docs/screenshots/chart-power-hemisphere.png) |

## 6. Interactive 3D viewer

Built with React Three Fiber from the vertex equations (no CAD model exists).

- Rotate, zoom, pan; reset camera; keyboard orbit (arrow keys), zoom (+/−) and reset (R).
- Presets: stowed 49.83°, intermediate 25°, deployed 0°; a fold-angle slider with live readouts of θ, facet tilt, crease fold angles, extents, projected area and ideal power.
- **Thick panels** mode never exceeds the thick-panel limit (50.33°). **Idealised surface** mode shows the zero-thickness geometry up to 55.9°, turns amber above the limit and says so.
- Optional 100 × 100 × 30 mm envelope outline; a sweep animation (hidden when the system asks for reduced motion); a text fallback when WebGL is not available.

![Idealised surface above the thick-panel limit](docs/screenshots/viewer-idealised-beyond-limit.png)

## 7. Technology stack

React 18, TypeScript (strict), Vite 6, Tailwind CSS 4, Three.js with React Three Fiber and drei, Recharts, KaTeX, React Router. Fonts: Space Grotesk, IBM Plex Sans, IBM Plex Mono (self-hosted through Fontsource). Data pipeline: Python (NumPy, SciPy, Shapely, Matplotlib, pymsis). Tests: Playwright (system Chrome) and axe-core.

## 8. Repository structure

```
src/            site source: pages, components, viewer, charts, geometry core, data
public/         static files: favicon, social preview, downloadable datasets (public/data)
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

All figures on the site come from JSON files in `public/data`, generated by `data-pipeline/`. Running `data-pipeline/run_all.sh` on a clean copy reproduces them exactly (checked for this release). See [docs/METHODOLOGY.md](docs/METHODOLOGY.md) for the equations and checks, [docs/PARAMETERS.md](docs/PARAMETERS.md) for the parameter table, and [docs/AUDIT_REPORT_R1.md](docs/AUDIT_REPORT_R1.md) for the engineering audit. `fea_r0.json` holds the earlier R0 finite-element results and is not regenerated; it is labelled R0 wherever it appears.

## 14. Limitations

The honest list is on the site under *What This Study Does Not Demonstrate*. In short: no CAD, no prototype, no structural analysis of R1′; the thick-panel section values, hinge mass, release mass, cell efficiency and temperature and ageing factors are placeholders or unverified; the deployed area is 33% of the 60,000 mm² target; the fit into the envelope is sensitive to a land tolerance of microns; the deployment path is undefined; and the work has not been independently reviewed. See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## 15. References

1. Zirbel et al., *Accommodating thickness in origami-based deployable arrays*, J. Mech. Des. 135(11):111005, 2013. doi:10.1115/1.4025372
2. Tachi, *Rigid-foldable thick origami*, Origami⁵, pp. 253–264, 2011.
3. Schenk & Guest, *Geometry of Miura-folded metamaterials*, PNAS 110(9):3276–3281, 2013. doi:10.1073/pnas.1217998110
4. Edmondson, Lang, Magleby, Howell, *An offset panel technique for thick rigidly foldable origami*, ASME IDETC 2014, DETC2014-35606. doi:10.1115/DETC2014-35606
5. Chen, Peng, You, *Origami of thick panels*, Science 349(6246):396–400, 2015. doi:10.1126/science.aab2870

Bibliographic details were checked; full texts were not read.

## 16. Website URL

Not deployed yet.

## 17. Screenshots

| Home | Mobile | Thick-panel land and gap |
|---|---|---|
| ![](docs/screenshots/home.png) | ![](docs/screenshots/home-mobile.png) | ![](docs/screenshots/chart-land-gap.png) |

| Viewer, intermediate | Viewer, deployed | Drag lifetime |
|---|---|---|
| ![](docs/screenshots/viewer-intermediate.png) | ![](docs/screenshots/viewer-deployed.png) | ![](docs/screenshots/chart-drag-lifetime.png) |

Regenerate with `npm run build && npm run screenshots`.

## 18. Licence

Code: MIT ([LICENSE](LICENSE)). Text, figures and data: no licence chosen yet (all rights reserved); CC BY 4.0 is proposed in the release checklist, pending the owner's approval.
