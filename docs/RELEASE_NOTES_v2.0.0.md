# Project Miura 2.0.0 (merged to `main` on 2 January 2027)

Second release: an area-optimisation study, a second design (R2), parametric CAD, and a viewer built from the CAD. Version 1.0.0 content and the R1′ baseline are unchanged.

## Added

- **Design search.** 2,085,454 packed candidates over sector angle, facet edges, thickness, rows × columns and hinge gap, with constraints applied afterwards and Pareto sets (no weighted score). Page: *Design optimisation and area improvement*. Report: `docs/OPTIMISATION_REPORT.md`.
- **R2, the selected design.** 7 × 9 = 63 facets of 18 × 27.5 mm, α 70°, T 1 mm, gap 0.75 mm, bevel 75°. +47.3% physical area and +39.2% solar-active area over R1′, stowed at 64.69° into 97.20 × 96.70 × 25.86 mm. Page: *Baseline vs optimised design*.
- **CAD.** `cad/`: CadQuery source, STEP, STL and GLB for R1′ and R2 in four fold states, verification records, and a first-issue drawing set (crease pattern, stowed arrangement, hinge section). Three candidate models (A, C, R0) are kept for the viewer and checks and are not offered for download.
- **Viewer.** CAD facet solids, a design selector, four fold states, a fold slider stopping at the thick-panel limit, toggles for envelope, dimensions, hinge axes, mounting plate and body, a side-by-side compare view, and fixed renders where WebGL is missing.
- **Baseline reconstruction.** `docs/BASELINE_RECONSTRUCTION.md`: R0 rebuilt against the brief's values. R0 does not fit the envelope (287.5 mm wide stowed) and weighs 457.6 g in the current model against a 300 g budget.
- 34 new parameter rows (83 in total), a CAD-against-browser consistency check (`npm run check:cad`), and `data-pipeline/run_all.sh` extended to the 2.0 steps.

## Changed

- Home, Engineering, Geometry, Thick-panel, CAD, Power, Drag, Structure, Documentation and About now show R2 next to R1′ where it applies. The CAD page no longer says that no CAD exists.
- Viewer controls: preset buttons now show their fold angles; the height readout includes the panel thickness (deployed height is the thickness, 1 mm, not zero).

## Headline results

- Like for like (R1′ hinge section, ≤ 64 facets): best physical area +11.8% with −7.9% active area; best active area +2.8%. R1′ is close to the best design that section allows.
- R2 (revised hinge section): 29,304 mm² physical (49% of the 60,000 mm² target), 17,763 mm² active, 187.4 g. Land headroom at zero stow margin about 11.7 µm (R1′ 5.7 µm).
- Folding lowers average power more for R2 (stowed lights 32% of flat, R1′ 49%). Lifetime at 500 km is 15% longer stowed than open for R2 (R1′ 10%).

## Known limits

- R2 depends on a hinge section (gap 0.75 mm, bevel 75°) that has not been designed. With R1′'s section the gain is small.
- The land (0.10 mm) is a placeholder; tolerances of 6 to 12 µm are not manufacturing figures anyone has agreed.
- The CAD is panels and hinge-axis markers. No hinge hardware, mechanism, release or actuator is designed. The editable source is a Python script; there is no FreeCAD, SolidWorks or Fusion project file.
- The drawings are a first issue: no tolerances, no material call-outs, not for manufacture.
- No finite-element model, prototype, vibration, thermal or flight test exists for R1′ or R2.
- Not independently reviewed. Tested in headless Chromium with software WebGL; no real-GPU, Safari or Firefox testing.
