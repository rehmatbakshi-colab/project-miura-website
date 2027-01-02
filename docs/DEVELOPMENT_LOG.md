# Development log

Times are approximate; all work was done in one continuous session with several pauses.

| Stage | What was done |
|---|---|
| Inventory | Listed the hand-over files and versions; recorded what is missing (no CAD, no notebooks, no literature PDFs, the two research repositories not visible). `docs/FILE_INVENTORY.md` |
| Baseline | Adopted R1′ as chosen by the owner. 4 × 8, 25 × 30 mm, α 56°, T 1 mm, gap 0.5 mm, bevel 70°, land 0.10 mm (placeholder) |
| Datasets | Rebuilt geometry, thick-panel limit, power, drag and master parameters in `data-pipeline/`. Confirmed that a clean re-run reproduces the committed JSON exactly |
| Model checks | Closed-form limit 50.3307° against 3-D separating-axis scan 50.341°. Found that the pack is 100 mm wide at 49.782°, so the land may grow by only about 6 µm. Added this to the site |
| Site build | React 18, Vite 6, TypeScript, Tailwind 4, React Three Fiber and Recharts. Ten pages. Interactive viewer limited to the thick-panel fold angle, with an idealised mode clearly labelled |
| Design | Dark palette and fonts from the brief. Sentence-case labels, one memorable element (the viewer), quiet pages elsewhere. Chart colours validated for the dark surface and backed by dash patterns, markers, legends and data tables |
| Fixes during build | Mass unit bug (degrees passed as radians); CSS layer order so Tailwind utilities win; chart captions rewritten to match the data (folding does not beat flat at the 0/30/60° cases); diagram label collisions; viewer zone labels; axe findings (link-in-text-block, scrollable-region-focusable, landmark-unique) |
| Tests | 253 browser checks over six viewports; geometry (236 values) and data checks; loading figures |
| Repository | Documentation, licence, workflows (CI; manual-only Pages), host configuration for Vercel and Netlify, deployment instructions. Local git only |

## Version 2.0 (branch `miura-2.0`)

| Stage | What was done |
|---|---|
| 2.0-A Audit and baselines | Read the live-site repository; rebuilt R0 and R1′; compared with the brief's preliminary values (`docs/BASELINE_RECONSTRUCTION.md`). Found that R0 does not fit the envelope and exceeds 300 g |
| 2.0-B Search | Full-factorial sweep, 2,085,454 packed rows; constraint sets applied afterwards; Pareto sets for two hinge sections. Bevel capped at 75° after an 80° run inflated the result by about 70%; α near 90° removed by a Miura-regime filter |
| 2.0-C Shortlist | Interference scan, hinge hardware, land headroom, power, drag and structural scaling for candidates A to E. R2 selected; D and E rejected |
| 2.0-D CAD | CadQuery model, STEP/STL/GLB, verification records, drawing set (first issue). Volume and pose checks against the Python model |
| 2.0-E Website | Viewer rebuilt on the CAD facet solids with a design selector, four fold states and part toggles; compare view; Design optimisation and Baseline vs optimised pages; existing pages updated |
| Fixes during 2.0 | Viewer height label (kinematic height excludes thickness); compare-view camera reset; a CAD page claim that no design overlaps above its limit (all do); page crash on the optimisation table where R0 has no land headroom (found by the browser tests); heat-table contrast and unlabelled scatter symbols (axe) |

## Not done

No finite-element model or physical build for R1′ or R2; no hinge hardware design. See `docs/PROJECT_STATUS.md` for the current state of the repository and deployment.
