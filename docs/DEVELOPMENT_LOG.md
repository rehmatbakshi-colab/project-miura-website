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

## Not done

Repository not created on GitHub; nothing deployed; no public URL; no CAD, finite-element model or physical build for R1′. See `docs/PROJECT_STATUS.md`.
