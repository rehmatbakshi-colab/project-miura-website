# Project Miura 1.0.0 (prepared, not published)

First release of the website and its data. Baseline design R1′.

## Included

- Ten pages: Home, Engineering overview, Origami geometry, Thick-panel engineering, CAD development, Power analysis, Orbital drag analysis, Structural analysis, Documentation, About.
- An interactive 3-D viewer of the thick-panel array, limited to the model's fold limit (50.33°), with a separate, labelled idealised mode up to 55.9°.
- Charts for extents, fold angles, land/gap sensitivity, power against sun angle and over the sun hemisphere, drag area and lifetime, mass, and R0 frequencies. Each has axis titles, units, tooltips, a legend, a source file and a data-table view.
- A 49-row master parameter table with status (requirement, calculated, assumption, placeholder, unverified) and source.
- A page "What this study does not demonstrate", open issues and source disagreements.
- Data pipeline that reproduces every dataset, geometry and data checks, and a browser test suite.

## Headline results (model, R1′)

- Fold limit 50.33° (zero-thickness limit 56°); stowed pack 99.7 × 99.1 × 22.9 mm.
- Deployed facet area 19,897 mm², 33% of the 60,000 mm² target.
- About 4.7 W after cell packing and wiring (3.9 W with placeholder derating).
- Open array shortens orbital lifetime by about 10% against the stowed pack.

## Known limits

The envelope fit tolerates only about 6 µm of extra land. No CAD, structural analysis or prototype exists for R1′. Several inputs are placeholders and are labelled. This is a desk study and not a flight-qualified design.

## Verification

253 of 253 browser checks passed on the production build (six viewports, accessibility checks for serious and critical issues, internal links, viewer, charts). External links (four DOI addresses) were not click-tested from the build environment.
