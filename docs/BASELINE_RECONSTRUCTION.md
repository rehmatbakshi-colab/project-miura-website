# PROJECT MIURA 2.0: baseline reconstruction

The 2.0 brief gave preliminary values for the original design, R0. They were rebuilt from the project's model and compared. The baseline figures were not changed to make the new design look better: R0 and R1′ numbers on the site come from the same functions that produced version 1.0.0 (`check:data` checks R1′ against the published limit 50.3307° and stow angle 49.8307°).

## R0 against the brief

| Quantity | Brief | Rebuilt | Result |
|---|---|---|---|
| Stowed envelope | 100 × 100 × 30 mm | same, used as the constraint | reproduced |
| Facet edges a × b, sector angle | 60 × 20 mm, 56° | same | reproduced |
| Panels | 64 facets, T = 2 mm | 8 × 8 = 64 facets, T = 2 mm | reproduced |
| Pattern area | 63,670 mm² | 63,670.1 mm² | reproduced |
| Flat size | 397.9 × 193.6 mm | 397.94 × 193.55 mm | reproduced |
| Aluminium panel mass | about 344 g | 343.8 g as a solid 2 mm slab; **250.7 g** with the bevel and gap of the project's thick-panel model | **different definition**; see below |
| FR4 panel mass | about 236 g | 235.6 g as a solid slab; 171.8 g in the thick-panel model | same difference |
| Ideal power at normal sun | about 24 W | 24.26 W ideal (15.60 W after derating) | reproduced |
| Mass budget | 300 g | 457.6 g total for R0 in the current model | **R0 exceeds the budget** |
| Area target | 60,000 mm² | R0 63,670 mm² (fits the target) | but see the next row |
| Fits the envelope | assumed | **No.** Stowed size 287.5 × 159.8 × 16.3 mm at its stow angle 45.707° | **R0 cannot be stowed in 100 × 100 mm** |

## What the differences mean

1. **Aluminium mass.** The brief's 344 g is the mass of a solid slab 63,670 mm² × 2 mm × 2.70 g/cm³. The project's thick-panel model removes the gap between panels and the back bevel, which leaves 250.7 g. Both are arithmetic from the same area; they answer different questions. The site uses the thick-panel figure, and says which.
2. **Total mass.** R0's array mass in the current model is 457.6 g: panels 250.7, hinge hardware 91.8, release and actuator allowance 55.0, cells and adhesive 45.0, wiring 15.0. Hinge hardware, release and actuator masses are placeholders. With any reasonable placeholders R0 is well above 300 g.
3. **R0 does not fit.** Its area meets the 60,000 mm² target but its pack is 287.5 mm wide when stowed. It would need about three times the envelope width. This is why a 60,000 mm² design that fits has not been found: no design in the search meets both.
4. **Earlier documents** (Rev A/B) quote 46.8° and 46.2° for R0's fold limit. The rebuilt limit is 46.207° (back corner governs); the 46.8° figure had no land.

## R1′ (the version 1.0.0 baseline)

| Quantity | Value |
|---|---|
| a, b, α | 25 mm, 30 mm, 56° |
| Layout | 4 rows × 8 columns = 32 facets |
| T, gap, bevel, land | 1 mm, 0.5 mm, 70°, 0.10 mm (placeholder) |
| Physical area | 19,896.9 mm² (33.2% of 60,000) |
| Solar-active area | 12,758.5 mm² |
| Fold limit / stow angle | 50.3307° / 49.8307° (0.5° margin) |
| Stowed size | 99.696 × 99.078 × 23.924 mm |
| Flat size | 165.8 × 134.0 mm |
| Array mass | 145.1 g |
| Land headroom at zero stow margin | 5.7 µm |

## Gaps in the reconstruction

- Values were rebuilt with the project's Rev B model scripts (`corr_model`, `corr_thick`, reused in `data-pipeline/v2_lib.py`). This document does not compare them against the cells of the Rev B workbook.
- No physical model of R0 or R1′ exists, so nothing was measured.
- How the 100 × 100 × 30 mm slab maps into the satellite (a mounting plate, a body, a hinge line) has not been specified by the owner. The viewer draws a mounting plate and a CubeSat body as reference geometry only.
