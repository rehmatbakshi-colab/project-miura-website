# Engineering audit report: R1′ baseline

Project Miura, release 1.0.0. Independent re-derivation of the Miura-ori solar array for a 3U CubeSat (100 × 100 × 340.5 mm, at most 4 kg, 500 km sun-synchronous orbit). This is a desk study. No CAD, finite-element model, prototype or test exists for R1′.

## 1. Scope and method

Inputs were the project files in the earlier hand-over (dossier, weekly work, Part 2 A–D, the first technical audit and Revision B corrections), listed in `docs/FILE_INVENTORY.md`. Each quantity on the website was recomputed from first principles in `data-pipeline/` and compared with the site's own browser implementation (`npm run check:geometry`, 236 comparisons) and with the committed datasets (`npm run check:data`). The pipeline reproduces every committed dataset exactly.

Baseline R1′: a 25 mm, b 30 mm, α 56°, 4 rows × 8 columns (32 facets), panel thickness 1 mm, hinge gap 0.5 mm, back bevel 70° from the panel normal, top-edge land 0.10 mm (placeholder), stowing margin 0.5°.

## 2. What is verified, and what is not

| Topic | Status | Basis |
|---|---|---|
| Miura-ori vertex model, extents, crease angles | Verified | Vertices built from the closed forms; edge lengths, planarity and dihedral angles measured directly at 30°, 50° and 56° |
| Thick-panel fold limit, 50.331° | Verified for the model | Closed form, and an independent 3-D separating-axis scan (50.341°, within 0.01°) |
| Pack size 99.696 × 99.078 × 22.924 mm | Calculated | Closed-form thick-panel pack at the stow angle 49.831° |
| Power, 4.72 W after cell packing and wiring | Calculated | Ray-cast self-shading on the facet model; cell efficiency, cell mass and wiring mass are unverified; temperature and end-of-life factors (3.91 W after them) are placeholders |
| Drag and lifetime | Calculated | NRLMSIS density, circular-orbit decay; drag coefficient 2.2 and bus mass 3.7 kg are assumptions |
| Mass, 145 g with aluminium panels | Calculated, partly placeholder | 55 g of release/actuator allowance and 29.5 g of hinge hardware are placeholders |
| Structural dynamics | R0 only | The finite-element results belong to the earlier 8 × 8 design. They are shown as R0 and not carried to R1′ |
| Literature | Bibliographic only | Five references checked against public records; full texts were not read. The four DOI links were not click-tested from this environment |

## 3. Findings

### Critical

None that stop the study. R1′ fits the envelope and the mass budget in the model.

### Major

1. **The envelope fit is fragile.** The pack is exactly 100 mm wide at θ = 49.78°, only 0.55° below the 50.33° limit, and the width changes by about 5.4 mm per degree. The land (0.10 mm) is a placeholder, and it is the most sensitive input: +0.02 mm of land lowers the limit by 1.97°. Even with no stowing margin, the land may grow by only about 5.7 µm before the pack no longer fits. This is a sensitivity of the model, not a proof that the design cannot be built; a real section design or more width margin is needed.
2. **Deployed area is 33% of the target** (19,897 mm² against 60,000 mm²). Options are more rows, a second wing, or accepting a smaller power target.
3. **No CAD, drawings or physical model for R1′.** The earlier drawings describe R0.
4. **No structural analysis for R1′, and no launch environment** to analyse against. R0 results (modes at 170, 274, 394, 500 and 513 Hz on the fine mesh) are not transferable; the coarse-mesh boundary condition changed the first mode by a factor of about 7 (175 Hz tip-held against 23.9 Hz root-only), so the support condition matters more than the mesh.

### Moderate

5. Hinge hardware for 1 mm panels is undesigned. The 0.30 mm clearance in the first pack direction is thin.
6. The deployment path from stowed pack to wing pose is undefined; the release, actuator and spring allowance is a placeholder.
7. Cell efficiency, cell mass and wiring mass are unverified; temperature and end-of-life factors are placeholders.
8. **Partial folding lowers average power.** Averaged over the sun hemisphere, folded power divided by flat power falls from 0.98 at θ = 10° to 0.485 at the stow angle. Folding beats the flat wing only when the sun is more than about 75–81° off the array normal, which is 14.5–20% of directions. At the 0°, 30° and 60° sun cases computed, folded power never exceeds flat power. The fold is a throttle, not a booster.
9. **The drag lever is small.** With the array open, lifetime is about 10% shorter than stowed (F10.7 = 150: 2.30 against 2.55 years). Stowed against no array is about 3%. Attitude matters far more: for the open array at F10.7 = 150, nose-on gives 10.62 years, broadside 1.98 years.

### Minor

10. About 1 g between the R0 mass model and the earlier workbook remains unreconciled.
11. Literature was read at abstract level.

## 4. Source disagreements found and resolved

R0 stowed fold angle is 46.1° in Revision B, but the finite-element model used 46.8°; both are shown. R0 does not fit the envelope. The full table is on the Documentation page and in `docs/FILE_INVENTORY.md`.

## 5. Trade-offs

- A thicker panel does not reduce the fold limit in this model; the land corner, not the thickness, sets it. Thickness does set the stowed height.
- Raising the hinge gap raises the limit (+0.92° per +0.1 mm); its effect on hinge strength and pack size has not been assessed separately. A narrower land raises the limit, but the land that can be manufactured is not yet known.
- More rows raise area and power but lengthen the pack and the load path.
- A larger stowing margin protects the fit against land error, but at 5.4 mm per degree it makes the pack wider.

## 6. Engineering acceptance checklist

- [x] Project files inventoried (`docs/FILE_INVENTORY.md`)
- [x] Geometry independently verified
- [x] Thick-panel mechanism assessed (closed form and 3-D scan)
- [~] Hinge and clearance issues investigated: clearances and the land/gap sensitivity are analysed; hinge hardware is not designed
- [x] Maximum fold angle checked (50.331°; stow 49.831°)
- [x] Power analysis audited
- [x] Drag analysis audited
- [~] Structural analysis assessed: R0 results reviewed; none exists for R1′
- [x] Mass budget checked (placeholders labelled)
- [x] Engineering trade-offs documented
- [x] Final parameters consolidated (`public/data/master_parameters.json`, `docs/PARAMETERS.md`, 49 rows)

[x] done and checked · [~] partly done, limit stated.

## 7. Information needed from the owner

Real land and hinge tolerances from the intended manufacturer; the launch provider's environment; approval to publish; the two existing research repositories (not visible from this workspace); the intended power target if 60,000 mm² is not a hard requirement.
