# PROJECT MIURA 2.0: design optimisation report

Scope: a search for a larger deployable array area than the R1′ baseline that still stows in the 100 × 100 × 30 mm envelope, is no heavier than 300 g, and keeps real thick panels from colliding. Everything here is calculation. Nothing has been built, tested or analysed by finite elements. The data behind every number is in `public/data/site_optimisation.json`, `site_designs.json` and `site_perf.json`; the scripts are `data-pipeline/v2_*.py`.

## 1. Four areas, kept apart

| Area | Definition | Where used |
|---|---|---|
| Physical (pattern) area | Sum of the parallelogram facet areas, rows × columns × a·b·sin α | Headline "deployable area" |
| Projected area | Silhouette of the folded array on a plane, at a stated fold angle and view direction | Drag |
| Solar-active area | Physical area × the fraction left after a 2.25 mm cell margin on every facet edge | Power |
| Effective illuminated area | Active area that is lit and not shaded by other facets, for a sun direction and fold angle | Power |

A bigger physical area does not give a bigger active area (small facets waste more to margins) and does not give more power when folded (facets shade each other).

## 2. Method

1. **Search grid.** α ∈ 14 values from 45° to 85°; a ∈ 14 values from 8 to 50 mm; b ∈ 14 values from 8 to 40 mm; T ∈ {0.5, 0.8, 1, 1.5, 2} mm; every rows × columns count that can fit; hinge gaps g ∈ {0.5, 0.75, 1} mm. That is 41,160 base combinations, 34,983 with a thick-panel fold limit, and 2,085,454 rows that fit the envelope when packed.
2. **Thick-panel limit** from the closed form used in version 1 (land corner or back corner, whichever governs). Each design is packed at its limit minus 0.5°.
3. **Constraints, applied afterwards** so any set can be reproduced from the same table: fits 100 × 100 × 30 mm; mass ≤ 300 g; at least 1 mm of clearance margin (robust); T ≥ 1 mm; ≤ 64 facets; Miura regime (stowed x-compaction ≥ 0.30, which removes accordion-like folds near α = 90°).
4. **Selection sets.** Counts after each filter: strict 2,085,452; robust 1,999,660; robust with T ≥ 1 mm 986,594; the same with ≤ 64 facets 840,187; Miura regime 428,283 (381,897 with ≤ 64 facets).
5. **Pareto sets** over physical area, solar-active area, mass and facet count, for two hinge sections (below).
6. **Shortlist checks** for named candidates: 3-D interference scan, hinge hardware contact, solid bounding box, land headroom, then power, drag and first-order structural scaling.

Two hinge sections were searched, because the answer depends on them:

- *Baseline section:* gap 0.5 mm, bevel 70° (the R1′ section).
- *Revised section:* gap 0.5, 0.75 or 1 mm, bevel up to 75°. A bevel above 75° was excluded after an early run with 80° inflated the result by about 70%.

## 3. Results

### Like for like (baseline hinge section, ≤ 64 facets)

R1′ is close to the best available. The best physical area found is 22,250 mm² (candidate A, +11.8%), but its solar-active area is 7.9% *lower* than R1′. The best solar-active area is 13,112 mm², +2.8%. Raising the envelope height from 30 to 50 mm gives no gain, because the width and length limits bind first.

### Revised hinge section

| Design | a × b (mm) | α | Rows × columns | Facets | Physical area (mm²) | vs R1′ | Active area (mm²) | vs R1′ | Mass (g) | Fold limit / stow angle | Land headroom (µm) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| R1′ baseline | 25 × 30 | 56° | 4 × 8 | 32 | 19,896.9 | – | 12,758.5 | – | 145.1 | 50.331° / 49.831° | 5.7 |
| A | 14 × 30 | 62° | 5 × 12 | 60 | 22,250.3 | +11.8% | 11,746.4 | −7.9% | 166.0 | 55.064° / 54.564° | 7.1 |
| **R2 (B), selected** | 18 × 27.5 | 70° | 7 × 9 | 63 | 29,304.3 | +47.3% | 17,762.7 | +39.2% | 187.4 | 65.190° / 64.690° | 11.7 |
| C | 27.5 × 30 | 70° | 6 × 6 | 36 | 27,908.9 | +40.3% | 19,369.7 | +51.8% | 172.9 | 65.190° / 64.690° | 8.2 |
| D (rejected) | 12 × 14 | 70° | 15 × 14 | 210 | 33,152.4 | +66.6% | 13,107.8 | +2.7% | 233.1 | 65.456° / 64.956° | 40.0 |
| E (rejected) | 20 × 27.5 | 85° | 12 × 5 | 60 | 32,874.4 | +65.2% | 21,269.1 | +66.7% | 198.4 | 74.213° / 73.713° | 5.9 |

All share T = 1 mm and land 0.10 mm (a placeholder). R2 uses gap 0.75 mm and bevel 75°; A, R1′ use 0.5 mm and 70°; C uses 0.75 mm and 75°.

### Why R2 was selected

- It keeps the layout below 64 facets, in the Miura regime (x-compaction 0.362), with a fold limit 14.9° above R1′ and more land headroom (11.7 µm against 5.7 µm).
- It is not the largest. D and E have more area and were rejected: D has 210 facets and only +2.7% active area for +66.6% physical area; E folds like an accordion (x-compaction 0.046), which is not the Miura behaviour this project is about.
- C has more active area (+51.8%) but fewer, larger facets, a pack 28.1 mm high (against 25.9 mm), and less land headroom. The choice between R2 and C is a judgement: R2 has more physical area and more facets to fold flat; C has more solar-active area. This study chose R2 for the larger physical area and better headroom and lists C as the alternative. **The owner should confirm this choice.**

The rule that picked R2 (stated on the website): the largest physical area among designs that keep solar-active area at or above R1′, have at most 64 facets, use T ≥ 1 mm, stay in the Miura regime, weigh 300 g or less, and fit the envelope with at least 1 mm margin in every direction. No weighted score is used. A different rule selects a different design, for example C.

## 4. What R2 costs

1. **It depends on a hinge section that has not been designed.** The +47.3% needs a gap of 0.75 mm and a 75° bevel. With the R1′ section (0.5 mm, 70°) the best design at the same facet limit is +11.8% physical and −7.9% active. Whether a real hinge fits a 0.75 mm gap with a 75° bevel is not known.
2. **The tolerance is microns.** R2 stows at its limit minus 0.5°. At zero stow margin the land could grow by about 11.7 µm before the pack stops fitting 100 mm (R1′: 5.7 µm). Those are not manufacturing tolerances anyone has agreed.
3. **Folding costs R2 more power.** Averaged over the sphere of sun directions, the stowed array lights 32.4% of what the same facets laid flat would (R1′: 48.6%). Folding is a throttle, and a stronger one for R2.
4. **The drag lever is larger.** Lifetime at 500 km with F10.7 = 150 is 2.17 years open and 2.57 years stowed (−15.4%); R1′ is 2.30 and 2.55 (−9.9%). These use a tumbling-area model and a fixed drag coefficient; solar activity moves the lifetime much more.
5. **It is still short of the 60,000 mm² target.** R2 reaches 48.8% of it (R1′: 33.2%).
6. **Mass.** 187.4 g for the array (panels 1.00 mm aluminium 6061 at 2.70 g/cm³, hinge hardware and release/actuator allowances, cells and adhesive, wiring). Hinge and release masses are placeholders. The budget is 300 g.
7. **Structure.** One-g root force and moment were scaled from mass and centroid distance (R2: 1.84 N and 0.140 N·m per gram of load factor). That is a scaling, not a stress or deflection result. There is no finite-element model for R1′ or R2.

## 5. Relaxation studies

**Land × gap.** The hinge gap and the land are the two numbers that the area gain depends on most. Best physical area (mm², at most 64 facets, bevel up to 75°, all other limits kept) for each pair:

| Gap g (mm) \ land ℓ (mm) | 0.02 | 0.05 | 0.10 | 0.15 | 0.20 |
|---|---|---|---|---|---|
| 0.5 | 30,041 | 29,304 | 22,250 | 15,592 | – |
| 0.75 | 30,041 | 30,041 | 29,304 | 22,250 | 17,466 |
| 1.0 | 30,147 | 30,041 | 29,304 | 27,037 | 22,250 |
| 1.5 | 32,600 | 30,601 | 30,041 | 30,041 | 29,304 |
| 2.0 | 33,469 | 32,600 | 32,560 | 30,601 | 30,041 |

Read along the land = 0.10 mm column: 22,250 at the R1′ gap of 0.5 mm, 29,304 at 0.75 mm (this is R2), and the same 29,304 at 1.0 mm. R2 takes the smallest gap that reaches that area. Gaps of 1.5 and 2.0 mm give more area still, but the study treated 0.5 to 1.0 mm as the plausible gap range, so R2 does not use them. A dash means the pair has no entry in the data. Table entries are the same designs repeating across cells; they are not separate optimisations of different accuracy.

**Envelope height:** no gain from 30 to 50 mm, because the 100 mm width and length bind first.

**Bevel:** capped at 75°.

## 6. What could make these numbers wrong

- The fold limit is closed form for a specific section; it was cross-checked against a 3-D separating-axis scan for R1′ (50.331° against 50.341°) and the CAD solids show no interference at the stowed state for every design.
- The land (0.10 mm) is a placeholder. The cell margin (2.25 mm) and cell efficiency are assumptions.
- Every result assumes a perfectly rigid, perfectly made panel and a zero-clearance hinge line at the gap centre.
- The area target in the brief (60,000 mm²) was not met by any design that satisfies the constraints.

## 7. Reproducing

`data-pipeline/run_all.sh` (with `WITH_CAD=1` for the CAD steps) regenerates the data; `npm run data:sync` copies it into the site; `npm test` checks the browser geometry against the CAD poses and the data files.
