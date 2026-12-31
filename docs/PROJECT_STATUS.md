# Project status

Release 1.0.0, prepared locally. Last updated 31 December 2026.

**Not published.** No GitHub repository has been created, nothing has been deployed, and there is no live address. The site and its history exist only in the working copy that was handed over. See `docs/DEPLOY_INSTRUCTIONS.md` for the steps to publish.

## Acceptance criteria

[x] done and checked · [~] partly done, limit stated · [ ] not done

### Engineering

- [x] Project files inventoried
- [x] Geometry independently verified
- [x] Thick-panel mechanism assessed
- [~] Hinge and clearance issues investigated (clearances and land/gap sensitivity analysed; hinge hardware not designed)
- [x] Maximum fold angle checked
- [x] Power analysis audited
- [x] Drag analysis audited
- [~] Structural analysis assessed (R0 results reviewed; none for R1′)
- [x] Mass budget checked (placeholders labelled)
- [x] Engineering trade-offs documented
- [x] Final parameters consolidated

### Website

- [x] Professional homepage
- [x] Complete navigation
- [x] Engineering pages
- [x] Geometry explanations
- [x] Thick-panel engineering section
- [x] CAD development section (states plainly that no R1′ CAD exists and sets out the plan)
- [x] Functional interactive 3D viewer
- [x] Fold-angle interaction (slider stops at the thick-panel limit; the idealised mode is labelled)
- [x] Power analysis graphs
- [x] Drag analysis graphs
- [~] Structural analysis section (R0 results and the R1′ gap; no R1′ analysis)
- [x] Technical documentation
- [x] References (bibliographic only)
- [x] Limitations
- [x] Responsive mobile design
- [~] No broken links or placeholder sections: all internal links and anchors pass; four external DOI links were not click-tested from the build environment
- [x] Production build tested

### GitHub

- [~] New project-miura-website repository prepared: complete as a local git repository; not created on GitHub
- [x] Existing two repositories preserved (not accessed or changed; they are not visible from this workspace)
- [x] Source code organised
- [x] Professional README created
- [x] .gitignore configured
- [x] Deployment configuration included (Vercel, Netlify, manual GitHub Pages workflow)
- [~] Public-release files reviewed: checklist written (`docs/RELEASE_CHECKLIST.md`); owner approvals pending
- [~] First release prepared: notes written; no tag and no GitHub release

### Public release

- [ ] Website deployed
- [ ] Deployed URL verified
- [ ] Website tested after deployment
- [ ] Technical documentation accessible online
- [ ] Repository linked to the website
- [x] Final project status documented (this file)

## Test evidence (production build, local)

| Check | Result |
|---|---|
| `npm run check:geometry` | pass, 236 comparisons |
| `npm run check:data` | pass, 49 parameter rows, limit 50.331° |
| `npx tsc -b` | no errors |
| `npm run build` | succeeds |
| Browser suite (`tests/e2e.mjs`) | 253 of 253 checks, six viewports: 1920×1080, 1440×900, 1366×768, 768×1024, 390×844, 360×740 |
| Covered by the suite | page render, headings and titles, no horizontal overflow, no console errors, viewer and slider, no-WebGL fallback, navigation dropdowns, Escape, keyboard and skip link, mobile menu, internal link and anchor crawl, chart tooltips and data tables, equations, data downloads, deep links, axe-core serious and critical issues |
| Data pipeline | clean re-run reproduces all seven committed datasets exactly |
| Loading, local preview, no throttling (transfer sizes as measured by the browser) | `/` 15 requests, 602 kB, first paint 312 ms; `/geometry` 24, 704 kB, 204 ms; `/power` 21, 692 kB, 192 ms; `/documentation` 17, 642 kB, 188 ms |
| Largest scripts, gzip | three.js 176 kB, charts 110 kB, react-three-fiber 94 kB, KaTeX 77 kB; they are separate chunks, and the viewer is lazy-loaded |

These are local figures on a fast connection, measured in headless Chrome with software WebGL. They are not field data. Rendering in a browser with a real GPU was not tested.

## Not done

- GitHub repository not created; nothing pushed; repository not made public.
- No deployment; no URL; nothing tested after deployment.
- No CAD model, finite-element model, prototype or physical test for R1′.
- External DOI links not click-tested here.
- Real-GPU, Safari and Firefox testing not done (Chromium only).
- The two existing research repositories were not available, so nothing in them was reviewed.

## Next steps for the owner

1. Read `docs/RELEASE_CHECKLIST.md` and decide the approvals (public visibility, which research material may appear, content licence).
2. Follow `docs/DEPLOY_INSTRUCTIONS.md` to create the repository (private), push, and import into Vercel.
3. Open the live address and repeat the checks in `docs/RELEASE_CHECKLIST.md`; then add the address to the README.
4. Replace the land-tolerance placeholder with a real manufacturing value and re-run the data pipeline (`docs/MAINTENANCE.md`).
