# Master parameter table (baseline R1')

Generated from `public/data/master_parameters.json` (83 rows, 2026-12-30). Do not edit by hand: change the data pipeline and run `npm run docs:parameters`.

Status: **requirement** set by the brief; **calculated** computed from other rows; **assumption** chosen; **placeholder** stand-in that needs a source; **unverified** from a source not yet checked.

| ID | Parameter | Value | Status | Source | Note |
|---|---|---|---|---|---|
| sat.dim | CubeSat envelope | 100 x 100 x 340.5 mm | requirement | project brief (3U) |  |
| sat.mass | Satellite mass limit | 4 kg | requirement | project brief |  |
| sat.orbit | Reference orbit | 500 km, sun-synchronous | requirement | project brief |  |
| req.env | Stowed envelope target | 100 x 100 x 30 mm | requirement | project brief |  |
| req.area | Deployed area target | 60000 mm2 | requirement | project brief | R1' delivers 33 % of this (shortfall disclosed) |
| req.mass | Array mass budget | 300 g | requirement | project brief |  |
| geo.pattern | Pattern | Miura-ori, 4 rows x 8 columns of facets (32 facets) | calculated | R1' selection (correction workflow E-01) | R1' chosen by the project owner on 2026-12-30 from options R0, R1', R3, R4 |
| geo.alpha | Sector angle alpha | 56 deg | requirement | project parameter |  |
| geo.a | Facet side a | 25 mm | calculated | R1' design search (corr_stage2.py) |  |
| geo.b | Facet side b | 30 mm | calculated | R1' design search |  |
| geo.area | Total facet area | 19896.9 mm2 | calculated | R x C x a b sin(alpha) |  |
| geo.flatW | Flat footprint, width (x) | 165.81 mm | calculated | theta = 0 |  |
| geo.flatL | Flat footprint, length (y) | 133.98 mm | calculated | theta = 0 |  |
| thick.T | Panel thickness | 1 mm | placeholder | R1' design search | structural capability of 1 mm panels not analysed |
| thick.gap | Hinge gap g | 0.5 mm | placeholder | project placeholder |  |
| thick.beta | Back bevel angle (from panel normal) | 70 deg | placeholder | R1' design search |  |
| thick.ell | Top-edge land l | 0.1 mm | placeholder | correction workflow E-30 | supplier minimum edge needed; very sensitive (see limit) |
| thick.limit | Thick-panel fold limit (theta) | 50.331 deg | calculated | corr_thick.theta_limit | 3-D scan: 50.341 deg |
| thick.cap | Land-bottom-corner cap | 50.331 deg | calculated | asin(sin(alpha) cos(atan(2 l / g))) | limit is set by l and g, not by T or beta, for this design |
| thick.zero | Zero-thickness limit | 56 deg | calculated | theta <= alpha |  |
| thick.margin | Stowing margin | 0.5 deg | assumption | correction workflow |  |
| thick.stow | Stowed fold angle theta_stow | 49.831 deg | calculated | limit - margin |  |
| pack.W | Stowed pack width | 99.7 mm | calculated | C s |  |
| pack.L | Stowed pack length | 99.08 mm | calculated | R u + t |  |
| pack.H | Stowed pack height, kinematic | 22.92 mm | calculated | v |  |
| pack.Hhw | Stowed pack height with hinge-hardware allowance | 23.92 mm | calculated | v + T | hinge hardware (knuckle ~1.5T x T) only checked in a 2-D section; 3-D clearance not checked |
| pack.fit | Fits 100 x 100 x 30 mm | yes: 99.70 x 99.08 x 23.92 mm (0.30 mm, 0.92 mm and 6.1 mm of margin) | calculated | comparison | margins smaller than typical dispenser tolerances: not assessed |
| geo.tilt | Facet tilt at stow, phi | 67.18 deg | calculated | sin(theta) = sin(alpha) sin(phi) |  |
| pow.ideal | Ideal peak power, flat, sun normal | 7.582 W | calculated | area x 1361 W/m2 x 0.28 | no losses |
| pow.eta | Cell efficiency | 0.28 | unverified | project value, no datasheet |  |
| pow.pack | Cell packing factor (cut-to-shape, 2.25 mm margin) | 0.6412 | calculated | inset geometry | range 0.5-0.8 for margins 1.5-3 mm |
| pow.wiring | Wiring factor | 0.97 | assumption | project value |  |
| pow.real | Realistic peak power (packing x wiring) | 4.716 W | calculated | above | temperature and end-of-life factors not applied |
| pow.real2 | Realistic with temperature 0.92 and end-of-life 0.90 | 3.905 W | placeholder | placeholders |  |
| pow.stow | Ideal power at stow, sun normal to base plane | 2.938 W | calculated | z-buffer ray test |  |
| mass.panels | Panel mass (Al 6061 density 2.70 g/cm3) | 41.8 g | calculated | bevelled facet volume x 32 | FR4 (1.85 g/cm3): 28.6 g |
| mass.hinge | Crease hardware | 29.5 g | placeholder | crease length x 0.0205 g/mm (project placeholder) |  |
| mass.allow | Release, actuator, spring allowances | 55 g | placeholder | project BOM placeholders |  |
| mass.cells | Cells and cover | 14.1 g | unverified | typical areal mass, no datasheet |  |
| mass.wire | Wiring | 4.7 g | unverified | typical areal mass |  |
| mass.total | Array mass total (Al) | 145.1 g | calculated | sum | budget 300 g: within budget; FR4 total 131.9 g |
| act.stroke | PQ12-100-6-R stroke | 20 mm | calculated | vendor listing (retail page) | datasheet not reviewed in full |
| drag.Abody | Tumbling-mean area, bare bus | 0.03905 m2 | calculated | Fibonacci 300 directions, shapely union |  |
| drag.Astow | Tumbling-mean area, stowed array | 0.04183 m2 | calculated | same |  |
| drag.Aopen | Tumbling-mean area, array open flat | 0.0465 m2 | calculated | same |  |
| drag.Cd | Drag coefficient | 2.2 | assumption | project assumption |  |
| drag.L.barebus | Decay lifetime from 500 km, F10.7 = 150, bare bus | 2.63 yr | calculated | NRLMSIS (pymsis), orbit-averaged | tumbling, Cd 2.2; not a mission lifetime prediction |
| drag.L.stowedarr | Decay lifetime from 500 km, F10.7 = 150, stowed array | 2.55 yr | calculated | NRLMSIS (pymsis), orbit-averaged | tumbling, Cd 2.2; not a mission lifetime prediction |
| drag.L.arrayope | Decay lifetime from 500 km, F10.7 = 150, array open | 2.3 yr | calculated | NRLMSIS (pymsis), orbit-averaged | tumbling, Cd 2.2; not a mission lifetime prediction |
| opt.rule | Selection rule for R2 | max physical area; solar-active area not below R1′; at most 64 facets; T ≥ 1 mm; Miura regime; mass ≤ 300 g; fits 100 × 100 × 30 mm with ≥ 1 mm margin | assumption | data-pipeline/v2_sweep.py | A chosen rule, stated before the sweep was read. Other rules select other designs (see the optimisation page). |
| opt.xcomp | Miura-regime filter (x-compaction at stow) | 0.3 | assumption | data-pipeline/v2_sweep.py | Excludes near-90° sector angles that degenerate into a one-way accordion fold. |
| opt.stowmargin | Stow margin below the thick-panel limit | 0.5 deg | assumption | data-pipeline/v2_sweep.py | Same as R1′. |
| r2.a | Facet edge a | 18 mm | calculated | data-pipeline/v2_select.py | Chosen by the sweep. |
| r2.b | Facet edge b | 27.5 mm | calculated | data-pipeline/v2_select.py | Chosen by the sweep. |
| r2.alpha | Sector angle α | 70 deg | calculated | data-pipeline/v2_select.py | Chosen by the sweep. |
| r2.R | Rows | 7 | calculated | data-pipeline/v2_select.py |  |
| r2.C | Columns | 9 | calculated | data-pipeline/v2_select.py |  |
| r2.facets | Facets | 63 | calculated | data-pipeline/v2_select.py | 7 × 9; R1′ has 32, R0 has 64. |
| r2.T | Panel thickness T | 1 mm | assumption | same as R1′ | Thinner panels were swept but not selected: there is no structural check for them. |
| r2.gap | Hinge gap g (revised section) | 0.75 mm | assumption | data-pipeline/v2_select.py | R1′ uses 0.5 mm. The R2 gain depends on this revised section; it is not designed in hardware. |
| r2.beta | Back bevel β (revised section) | 75 deg | assumption | data-pipeline/v2_select.py | R1′ uses 70°. Capped at 75°, the top of the range examined in the earlier hinge study. |
| r2.ell | Land ℓ | 0.1 mm | placeholder | same as R1′ | Placeholder. A 12 µm land growth would stop the pack fitting (see r2.headroom). |
| r2.area | Physical pattern area | 29304.3 mm2 | calculated | data-pipeline/v2_select.py | +47.3 % against R1′ (19897 mm2); -54.0 % against R0 (63,670 mm2, which does not fit the envelope). |
| r2.top | Top-face area (gap-inset) | 27192.2 mm2 | calculated | data-pipeline/v2_select.py |  |
| r2.active | Solar-active area (2.25 mm cell margin) | 17762.7 mm2 | calculated | data-pipeline/v2_select.py | +39.2 % against R1′ (12759 mm2). |
| r2.limit | Thick-panel fold limit (closed form) | 65.19 deg | calculated | data-pipeline/v2_select.py | Governed by the back corner; the land corner is within 0.07° of governing. |
| r2.scan | Thick-panel fold limit (3-D contact scan) | 65.2 deg | calculated | data-pipeline/v2_select.py | +0.010° against the closed form. |
| r2.stow | Stow angle | 64.69 deg | assumption | data-pipeline/v2_select.py | Limit minus 0.5°. |
| r2.packW | Stowed width (kinematic) | 97.198 mm | calculated | data-pipeline/v2_select.py |  |
| r2.packL | Stowed length (kinematic) | 96.698 mm | calculated | data-pipeline/v2_select.py |  |
| r2.packH | Stowed height incl. 1 mm hinge allowance | 25.86 mm | calculated | data-pipeline/v2_select.py | Allowance is a placeholder; no hinge hardware is designed. |
| r2.bbox | Stowed solid bounding box (CAD) | 96.87 x 95.78 x 24.17 mm | calculated | cad/verification/R2.json | Panels only, without the allowance. Smaller than the kinematic extents. |
| r2.flat | Flat (deployed) extents | 152.2 x 198.7 mm | calculated | data-pipeline/v2_select.py | Wing expanded about the pack centre; root attachment not designed. |
| r2.headroom | Land growth that stops the pack fitting | 11.7 um | calculated | data-pipeline/v2_select.py | Zero stow margin. R1′ has 5.7 µm. Every optimum found is tolerance-fragile. |
| r2.fitwindow | Fit window (limit minus smallest angle with W ≤ 100 mm) | 0.958 deg | calculated | data-pipeline/v2_select.py | The stow margin (0.5°) must stay inside this. |
| r2.mass | Array mass (aluminium panels) | 187.4 g | calculated | data-pipeline/v2_select.py | Panels from CAD volume; hinge hardware and allowances are placeholders. |
| r2.mass.panels | Mass: aluminium panels | 53.3 g | calculated | data-pipeline/v2_select.py |  |
| r2.mass.hinge | Mass: hinge hardware | 51.5 g | placeholder | data-pipeline/v2_select.py | 0.0205 g per mm of crease (same placeholder as R1′). |
| r2.mass.allow | Mass: release and actuator allowance | 55 g | placeholder | data-pipeline/v2_select.py | Same allowance as R1′. |
| r2.mass.cells | Mass: cells, adhesive and wiring | 27.6 g | assumption | data-pipeline/v2_select.py |  |
| r2.power | Flat-wing power, sun normal (real) | 6.57 W | assumption | data-pipeline/v2_perf.py | Cell efficiency 0.28 (unverified), wiring 0.97; temperature and end-of-life factors are placeholders. |
| r2.life.open | Orbital lifetime, array open (F10.7 150) | 2.17 yr | calculated | data-pipeline/v2_perf.py | Tumbling mean area, Cd 2.2, NRLMSIS. |
| r2.life.stow | Orbital lifetime, array stowed (F10.7 150) | 2.57 yr | calculated | data-pipeline/v2_perf.py | Open-array penalty -15.4 %. |
