# Methodology

How each number on the site is produced, and how it was checked. Baseline: R1′ (4 × 8, a 25 mm, b 30 mm, α 56°, T 1 mm, g 0.5 mm, β 70°, ℓ 0.10 mm, stowing margin 0.5°).

## Geometry

Vertex model: `x = i·s`, `y = j·u + t·(i mod 2)`, `z = v·(j mod 2)` with `u = b cos θ`, `v = b sin θ`, `t = a cos α / cos θ`, `s = a √(1 − (cos α/cos θ)²)`; valid for 0 ≤ θ ≤ α. Crease fold angles `ρ_a = 2 asin(sin θ / sin α)` (zigzag, length a) and `ρ_b = 2 asin(tan θ / tan α)` (straight, length b). Extents W = C·s, L = R·u + t, H = v.

Checks (`data-pipeline/build_geometry.py`): vertices built from the formulas; edge lengths, interior angles, planarity and dihedral angles between facet normals measured directly at θ = 30°, 50°, 56° and compared with the closed forms. The browser implementation (`src/lib/miuraCore.ts`) is compared with the Python datasets by `npm run check:geometry` (236 values, tolerance 1e-3 because the stored sweep rounds θ to four decimals).

## Thick-panel limit

Closed form (hinge on the top face, land ℓ, bevel β, gap g, thickness T): `x_b = g/2 + (T−ℓ)tan β`, `γ_b = atan(T/x_b)`, `γ_ℓ = atan(ℓ/(g/2))`, `ρ_max = π − 2 max(γ_b, γ_ℓ)`, `θ_zz = asin(sin α sin(ρ_max/2))`, `θ_st = atan(tan α sin(ρ_max/2))`, limit = min. For R1′ the land corner governs: `θ_cap = asin(sin α cos atan(2ℓ/g)) = 50.331°`, independent of T and β. Cross-check: a 3-D separating-axis scan of the 4 × 8 array of thick facets finds first contact at 50.341°.

Envelope fit: pack width is 100 mm at θ = 49.78°; `scripts` and the Thick-panel page compute the land at which the limit falls to that angle (about 6 µm above the design land).

## Power

Ideal power `P = G₀ η Σ A_k max(0, n_k · s)` over lit facets, G₀ = 1361 W/m², η = 0.28 (unverified). Self-shading by a z-buffer ray cast. Realistic factors: cell packing 0.641 (cut-to-shape cells with a 2.25 mm margin, from facet geometry), wiring 0.97, temperature 0.92 and end of life 0.90 (placeholders). Hemisphere average over 200 quasi-uniform directions (Fibonacci sphere), shaded.

## Drag and lifetime

Density from NRLMSIS via `pymsis`, 21 June 2026 profile averaged over four longitudes and five latitudes, Ap 15, F10.7 constant at 70/100/150/200 sfu or following a cycle. Circular-orbit decay `da/dt = −C_D (A/m) ρ √(μ a)`, integrated in 2-day steps from 500 km to 150 km. C_D 2.2 (assumed). Mass 3.7 kg bus (assumed) + array. Area is the mean projected area of a random tumble over 300 directions, plus three fixed attitudes. The array is a wing on the +X face; the stowed pack is the same wing at the stow angle.

## Mass

Panels: facet volume (top, land, bevel, back, notches as modelled) × density; hinge hardware, release and actuator allowance are placeholders; cell and wiring masses are scaled from areas with unverified areal densities.

## Structure

None for R1′. `fea_r0.json` holds R0 results from the earlier study and is labelled as such.

## Reproducibility

`data-pipeline/run_all.sh` regenerates `data-pipeline/out/*.json`. For this release the output was compared with the committed `public/data/*.json` and matched exactly. `npm run data:sync` copies new outputs into the site; `npm run check:data` then verifies that the two copies agree.

## Status vocabulary

requirement (from the brief) · calculated (computed from other rows) · assumption (chosen) · placeholder (stand-in needing a source) · unverified (from a source that has not been checked).

# Version 2.0 additions

Version 2.0 adds a design-space search, a second design (R2), parametric CAD and a viewer built from that CAD. The R1′ methods above are unchanged. Detail and results: `docs/OPTIMISATION_REPORT.md`; baseline checks: `docs/BASELINE_RECONSTRUCTION.md`; CAD: `cad/README.md`.

## Four areas

Physical (pattern) area, projected area, solar-active area and effective illuminated area are separate quantities and are never mixed in a comparison. The definitions are on the Design optimisation page and in the optimisation report.

## Design-space search

`data-pipeline/v2_sweep.py` evaluates a full-factorial grid over α, a, b, T and every rows × columns count that can fit, for three hinge gaps, using the closed-form thick-panel limit from version 1. Each design is packed at its limit minus 0.5°. Constraints (envelope, 300 g mass, 1 mm robust margin, T ≥ 1 mm, ≤ 64 facets, stowed x-compaction ≥ 0.30) are applied after the evaluation, so that every selection set comes from the same table. Pareto sets are taken over physical area, solar-active area, mass and facet count. No weighted score is used and no design is selected on area alone.

Two hinge sections are searched and reported separately: the R1′ section (gap 0.5 mm, bevel 70°) and a revised section (gap 0.5 to 1 mm, bevel up to 75°). The headline improvement depends on the revised section, which has not been designed in detail.

## Shortlist checks (`v2_select.py`, `v2_perf.py`)

For the named candidates: a 3-D separating-axis interference scan of the thick panels, a hinge-hardware contact check, the solid bounding box, and the land headroom (how much the land could grow at zero stow margin before the pack stops fitting 100 mm). Solar power uses the version 1 z-buffer self-shading method over 60 sun directions; drag lifetime uses the version 1 tumbling-area and decay model; structural results are scalings from mass and centroid distance, not stress analysis.

## CAD (`cad/`)

`miura_cad.py` builds each design with CadQuery from the same vertex equations and thick-panel section as the analysis, in four rigid fold states. It then checks the solid against the Python model: panel volume, top-face area, interference at each state, and interference just below and above the fold limit. `npm run check:cad` compares the website's kinematics with the CAD poses (69 checks) so that the viewer and the CAD cannot drift apart. The CAD is a model of panels and hinge-axis markers only; there is no hinge hardware, mechanism, release or actuator.

## Reproducibility

`data-pipeline/run_all.sh` now runs both parts; `WITH_CAD=1` adds the CAD rebuild. `scripts/sync-cad.mjs` copies the four approved download files from `cad/release/` into the build.
