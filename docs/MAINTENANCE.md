# Maintenance guide

## Everyday commands

| Task | Command |
|---|---|
| Run the site locally | `npm run dev` |
| Check geometry and data | `npm test` |
| Production build | `npm run build` |
| Browser tests on the build | `CHROME_PATH=/path/to/chrome npm run test:e2e` |
| Local load figures | `npm run test:perf` |
| Regenerate README screenshots | `npm run build && npm run screenshots` |
| Regenerate the social preview | `npm run social-preview` |
| Rebuild the CAD and its downloads | `cd cad && python3 build_all.py R1p R2 RA RC R0 && python3 drawings.py && python3 make_release.py` (needs cadquery; see `cad/README.md`) |
| Check browser kinematics against the CAD | `npm run check:cad` |
| Quick browser test pass (desktop only) | `QUICK=1 CHROME_PATH=/path/to/chrome npm run test:e2e` (release runs use no `QUICK`) |

## Changing a design parameter (for example the land ℓ)

1. Edit the baseline values in `data-pipeline/miura_lib.py` (`R1P`) and in `src/lib/miuraCore.ts` (`R1P`). They must match.
2. `cd data-pipeline && pip install -r requirements.txt && ./run_all.sh`.
3. `npm run data:sync` to copy the new JSON into `src/data` and `public/data`.
4. `npm run check:geometry && npm run check:data`. `check-data.mjs` contains the headline values (limit 50.3307°, stow 49.8307°, scan 50.341°); update them deliberately.
5. Read every page. Prose that quotes a number by hand (not from `src/lib/facts.ts`) must be updated: search for the old number in `src/pages`. Home, Engineering and Documentation hold the most.
6. `npm run docs:parameters`, `npm run build`, `npm run test:e2e`, then regenerate screenshots.
7. Add a line to `docs/DEVELOPMENT_LOG.md` and, for a release, `docs/RELEASE_NOTES_v*.md`.

## Adding or changing a chart

Charts live in `src/charts/Charts.tsx` and wrap one `LineChartBase`. Each must have axis titles with units, a legend, a tooltip, a source line naming the JSON file, and a data-table view; colours come from `src/lib/palette.ts` (validated for the dark surface). Plot only data that exists; do not interpolate or smooth.

## Adding a page

Add the file in `src/pages`, a lazy route in `src/App.tsx`, a nav entry in `src/components/Layout.tsx`, and the route to `ROUTES` in `tests/e2e.mjs`. Use `<Page>` so the title, heading and focus handling are consistent.

## Updating dependencies

`npm outdated`, update in small groups, then `npm run build` and `npm run test:e2e`. Three.js and React Three Fiber/drei versions must be compatible with each other (R3F 8 pairs with React 18 and drei 9).

## Branches and releases

`main` is the released state; deployments follow it. Work on `develop` or short feature branches and merge to `main` after `npm test`, `npm run build` and the e2e suite pass. Tag releases `vMAJOR.MINOR.PATCH` and write notes in `docs/RELEASE_NOTES_vX.Y.Z.md`.

## Rules for content

- Never present a placeholder or unverified value without its status.
- Do not remove an unfavourable result to improve the story. Add context instead.
- Do not publish research files, drawings, animations or documents that the owner has not approved. The repository ships datasets, scripts and, since 2.0, the four CAD download files in `cad/release/` (three zips and the drawing PDF). Any other file added to `scripts/sync-cad.mjs` needs the owner's approval first.
- No keys, credentials or personal details in the repository. The site has no backend and needs no secrets.
