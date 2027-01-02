# Project status

Version 2.0.0, developed on the branch `miura-2.0` (branched from `main` at 7be1441) and merged to `main` on 2 January 2027 with the owner's approval. Last updated 2 January 2027.

**Approvals given by the owner on 2 January 2027:** push and merge to `main`; the four CAD files in `cad/release/` as public downloads; R2 as the design the site calls "optimised". The content licence is still undecided.

**Deployment: build reported complete by Vercel; live site not verified.** The owner reports that version 1.0.0 is live at https://project-miura-website.vercel.app/ with the repository connected to Vercel, so the merge triggers a production deploy. Whether the new version is live has to be confirmed by opening the address; this file is not edited to claim it until that has been done. Until then treat deployment as unverified.

## 1. Existing status (before 2.0)

Version 1.0.0: ten pages, R1′ baseline, a viewer built from vertex equations (no CAD), 49 parameter rows, 253 browser checks. No CAD model, finite-element model or prototype. The owner's other two repositories (`kepler-exoplanet-ml-comparison`, `spherex-wanderer`) are research repositories and were not opened, changed or referenced.

## 2. Baseline parameters

| | R1′ (site baseline) | R0 (original) |
|---|---|---|
| a × b, α | 25 × 30 mm, 56° | 60 × 20 mm, 56° |
| Layout, facets | 4 × 8 = 32 | 8 × 8 = 64 |
| T, gap, bevel, land | 1 mm, 0.5 mm, 70°, 0.10 mm (placeholder) | 2 mm, 0.5 mm, 60°, 0.10 mm |
| Physical area | 19,896.9 mm² | 63,670.1 mm² |
| Solar-active area | 12,758.5 mm² | 42,193.3 mm² |
| Fold limit, stow angle | 50.3307°, 49.8307° | 46.207°, 45.707° |
| Stowed size | 99.696 × 99.078 × 23.924 mm | 287.5 × 159.8 × 16.3 mm (does not fit) |
| Array mass (model) | 145.1 g | 457.6 g |

The brief's preliminary values for R0 were reproduced, with one difference of definition (aluminium panels 343.8 g as solid slabs against 250.7 g in the thick-panel model). R1′ figures are unchanged from 1.0.0 and are checked against the published limit by `npm run check:data`. Detail: `docs/BASELINE_RECONSTRUCTION.md`.

## 3. Findings

1. R0 cannot be stowed in 100 × 100 mm and exceeds the 300 g budget. No design in the search meets the 60,000 mm² target and the envelope together.
2. With R1′'s hinge section (gap 0.5 mm, bevel 70°), R1′ is close to the best available: the largest physical area found is +11.8% but with 7.9% less solar-active area; the best active area is +2.8%.
3. A wider gap (0.75 mm) and steeper bevel (75°) allow a much larger array (R2, +47.3% physical, +39.2% active). That hinge section has not been designed.
4. Tolerances are microns: land headroom at zero stow margin is 5.7 µm for R1′ and 11.7 µm for R2.
5. Folding costs R2 more power than R1′ (stowed lights 32% of flat, against 49%); the drag-lifetime lever is larger (−15.4% against −9.9%).
6. Raising the envelope height from 30 to 50 mm gives no gain.

## 4. Candidates

| Design | Layout | Facets | Physical area (mm²) | Active area (mm²) | Mass (g) | Outcome |
|---|---|---|---|---|---|---|
| R1′ | 4 × 8, 25 × 30, α 56° | 32 | 19,896.9 | 12,758.5 | 145.1 | baseline |
| A | 5 × 12, 14 × 30, α 62° | 60 | 22,250.3 (+11.8%) | 11,746.4 (−7.9%) | 166.0 | best like for like on area; loses active area |
| **R2 (B)** | 7 × 9, 18 × 27.5, α 70° | 63 | 29,304.3 (+47.3%) | 17,762.7 (+39.2%) | 187.4 | **selected** |
| C | 6 × 6, 27.5 × 30, α 70° | 36 | 27,908.9 (+40.3%) | 19,369.7 (+51.8%) | 172.9 | alternative with the most active area |
| D | 15 × 14, 12 × 14, α 70° | 210 | 33,152.4 | 13,107.8 | 233.1 | rejected: 210 facets, little active area |
| E | 12 × 5, 20 × 27.5, α 85° | 60 | 32,874.4 | 21,269.1 | 198.4 | rejected: accordion fold (x-compaction 0.046) |

## 5. Optimisation results

2,085,454 packed candidates (41,160 base combinations); constraint sets applied afterwards; Pareto sets for two hinge sections; relaxation studies over land × gap, envelope height and bevel. No weighted score. Report: `docs/OPTIMISATION_REPORT.md`; page: `/optimisation`.

## 6. Selected design (R2)

7 × 9 = 63 facets of 18 × 27.5 mm, α 70°, T 1 mm, gap 0.75 mm, bevel 75°, land 0.10 mm (placeholder). Fold limit 65.19°, stowed at 64.69° into 97.198 × 96.698 × 25.86 mm (CAD solid bounding box 96.873 × 95.776 × 24.166 mm, panels only). Flat 152.2 × 198.7 mm. 29,304 mm² physical (49% of the 60,000 mm² target), 17,763 mm² active, 187.4 g. Selected by a stated rule (largest physical area among designs that keep active area at or above R1′, ≤ 64 facets, T ≥ 1 mm, Miura regime, ≤ 300 g, 1 mm robust margin); a different rule selects C. The owner confirmed R2 as the basis of "optimised" on 2 January 2027.

## 7. CAD files

| File | What | State |
|---|---|---|
| `cad/miura_cad.py`, `build_all.py`, `drawings.py`, `make_release.py` | Parametric CadQuery source and build scripts | committed |
| `cad/verification/*.json` | CAD against analysis, five designs | committed |
| `cad/drawings/` | First-issue drawings (PDF, SVG): crease pattern, stowed arrangement, hinge section | committed |
| `cad/release/` | Four approved downloads: STEP, STL and GLB zips (R1′ and R2, four fold states each) and the drawing PDF, 7.1 MB in total | committed; public only after merge |
| `cad/step/`, `stl/`, `glb/` | Working output, 74 MB | git-ignored; rebuild with `cad/build_all.py` |

CAD results: panel volume within 0.002% of the analytic volume; browser kinematics against CAD poses to about 10⁻¹⁵ (69 checks); zero solid interference in every stowed state; interference above the fold limit in every design (0.004 to 3.6 mm³), as expected. **Limits:** the editable source is a Python script, not a GUI project file; hinge pins are markers, with no hinge hardware, mechanism, release or actuator; each fold state is a rigid pose; drawings have no tolerances and are not for manufacture.

## 8. Website changes

Twelve pages (new: *Design optimisation and area improvement*, *Baseline vs optimised design*); viewer rebuilt on the CAD facet solids with a design selector, four fold states, slider to the thick-panel limit, part toggles, live readouts of the four areas, a side-by-side compare view, and fixed renders for browsers without WebGL; existing pages updated for R2; CAD downloads of the four approved files; 83 parameter rows; *What this study does not demonstrate* extended. Details: `docs/RELEASE_NOTES_v2.0.0.md`.

## 9. GitHub changes

Existing repository `rehmatbakshi-colab/project-miura-website` only; no new repository; private, not made public. All 2.0 work was committed on the branch `miura-2.0` (four commits plus this approvals update) and merged to `main` by fast-forward. README, `docs/PROJECT_STATUS.md`, methodology, file inventory, development log, maintenance guide, parameter table, optimisation report, baseline reconstruction, release notes and `cad/README.md` are updated or added. `vercel.json` is unchanged; the existing build command runs `scripts/sync-cad.mjs` (copies the four approved files into the build).

## 10. Deployment status

Merged to `main` (commit f19eb1c, 2 January 2027), which triggers the existing Vercel production deploy (no configuration change). GitHub shows Vercel's commit status for f19eb1c as "Deployment has completed" (state: success). **Not verified:** the live address could not be opened from the build environment (the fetch tool refuses it and web search does not list it), so the 2.0 headings, viewer, downloads and console have not been checked on the live site. No claim is made that the new version is live until that is done.

## 11. Remaining problems

- Owner decisions still open: the content licence (the text, figures and data have no licence chosen; CC BY 4.0 is proposed).
- R2's gain needs a designed hinge section (gap 0.75 mm, bevel 75°).
- Land (0.10 mm) and the 6 to 12 µm headroom are placeholders and unreviewed tolerances; manufacturer values are needed.
- No hinge hardware, mechanism, release or actuator design; hinge, release and wiring masses are placeholders.
- No finite-element model or prototype; structure results are scalings only.
- How the 100 × 100 × 30 mm slab mounts on the satellite is unspecified (plate and body in the viewer are reference geometry).
- No GUI-native CAD file; the drawings are a first issue.
- Not independently reviewed. Tested in Chromium with software WebGL only.
- External DOI links were not click-tested.

## Acceptance checklists

[x] done and checked · [~] partly done, limit stated · [ ] not done

### Engineering

- [x] Existing site and repository inspected; baselines reconstructed and compared with the brief
- [x] R0 and R1′ values verified; R1′ unchanged
- [x] Parameter sweep: a, b, α, rows, columns, T, gap, bevel, land, envelope height (fold angle handled through the thick-panel limit)
- [x] Physical, projected, solar-active and effective illuminated area kept separate
- [x] Thick-panel feasibility separate from the zero-thickness model
- [~] Hinge and clearance checks (clearance, land headroom and hardware contact checked; no hinge designed)
- [x] Mass accounting, placeholders labelled
- [x] Solar and drag comparison
- [~] Structural: scaling only; no finite-element analysis
- [x] Pareto analysis with no hidden score; selection rule stated; negative results reported

### CAD

- [x] Parametric model (CadQuery source) that rebuilds from parameters
- [x] STEP, STL, GLB; four fold states for R1′ and R2
- [x] Drawings (first issue, no tolerances)
- [x] Cross-check against the Python results (volume, poses, limit, interference)
- [x] CAD README with requirements, limits and rebuild steps
- [~] Hinges: axis markers only
- [ ] GUI-native project file (not produced; the source is a Python script)

### Website

- [x] Viewer from the CAD: rotate, zoom, pan, reset, design presets, fold slider, live dimensions, facet count, area readouts, annotations, component toggles
- [x] Baseline-vs-improved comparison view
- [x] New sections and pages; existing pages updated; downloads for approved files only
- [x] Fallback for no WebGL (fixed renders and a side profile)
- [x] Production build, no console errors, mobile layouts, internal links, accessibility (serious and critical) on the build
- [~] Performance: measured locally (table below); real-GPU, Safari and Firefox not tested

### GitHub and deployment

- [x] Existing repository used; the owner's other two repositories untouched; repository private
- [x] Documentation and status files updated; no secrets or temporary files in the commits; large working output excluded
- [x] Branch pushed and merged to `main` (owner approved)
- [ ] Deployed and verified on the live address (not verified; see section 10)

## Test evidence (production build, local, this session)

| Check | Result |
|---|---|
| `npx tsc -b` | no errors |
| `npm run build` | succeeds |
| `npm run check:geometry` | pass, 236 comparisons (worst difference 2.14 × 10⁻⁴ mm or deg) |
| `npm run check:cad` | pass, 69 checks (pose difference at most 1.8 × 10⁻¹⁵) |
| `npm run check:data` | pass, 83 parameter rows, limit 50.331° |
| Browser suite (`tests/e2e.mjs`) | 352 of 352 checks, six viewports: 1920×1080, 1440×900, 1366×768, 768×1024, 390×844, 360×740 |
| Covered by the suite | page render and headings for 12 pages, no horizontal overflow, no console errors, viewer (design selector, four fold states, slider, thick and idealised modes, toggles, camera, sweep), compare view, optimisation page, CAD model files, no-WebGL fallback with the fixed render, navigation, keyboard, mobile menu, internal links, chart tooltips and data tables, data and CAD downloads (real files, correct type), axe-core serious and critical issues |
| 2.0 data pipeline, clean re-run in a scratch copy (114 s) | reproduces `site_designs`, `site_perf`, `site_optimisation` and `master_parameters` exactly (the only differences are a CAD build timing field and the release file sizes, which the scratch copy did not have). The CAD was not rebuilt in that re-run |
| CAD rebuild | `build_all.py` for a single design reproduced its verification record; `make_release.py` reproduces the three zips with identical file contents |
| Local loading (preview server, no throttling, transferred bytes) | `/` 18 requests, 664 kB, FCP 188 ms; `/geometry` 27, 765 kB, 144 ms; `/cad` 22, 723 kB; `/optimisation` 22, 830 kB, 140 ms; `/compare` 27, 726 kB; `/power` 22, 738 kB; `/documentation` 18, 699 kB. Version 1.0.0 was 602 to 704 kB on the four pages then measured |
| Largest scripts, gzip | three.js 177 kB, charts 113 kB, optimisation data 113 kB (loaded only on the pages that need it), react-three-fiber 104 kB, KaTeX 77 kB, main 61 kB; the viewer is lazy-loaded |

Headless Chrome with software WebGL on a fast connection; not field data.

## Next steps for the owner

1. Open https://project-miura-website.vercel.app/ after Vercel finishes building (the Vercel dashboard shows the state of the latest production deployment) and check `/optimisation`, `/compare` and the four downloads on `/cad`. If it shows the old site, check the deployment log in Vercel.
2. Send the live address as plain text in a message so the new version can be checked from here.
3. Choose a content licence (or leave it as all rights reserved).
4. Replace the land placeholder and hinge masses with real values when a manufacturer or design exists, and re-run `data-pipeline/run_all.sh`.
