# Release checklist, version 1.0.0

Tick each box before making anything public. Items marked **owner** need a decision from the repository owner.

## Approvals (owner)

- [ ] **Public visibility.** The repository is created private. Make it public only after the items below are approved.
- [ ] **Research content.** The site pages, datasets (`public/data`), `data-pipeline/` scripts and `docs/` describe unpublished research. Confirm each may be public. The earlier Word/PDF/Excel documents, drawings, animations and FEA meshes are **not** in this repository and were not published.
- [ ] **R0 finite-element results** (`public/data/fea_r0.json`): confirm they may be shown (they are labelled R0).
- [ ] **Content licence.** Code is MIT. Choose a licence for text, figures and data (proposed: CC BY 4.0) or keep all rights reserved. Update `README.md`, `LICENSE` and the About page.
- [ ] **Author attribution and contact.** Commits are authored as "Claude" with a co-author trailer. Decide whether to rewrite author details, and whether to publish a contact route. None is published now.
- [ ] **Statements about the work.** Read the Documentation page "What This Study Does Not Demonstrate" and the open issues. Confirm you are content to publish the unfavourable results (area shortfall, fragile envelope fit, no power gain, small drag lever).

## Technical

- [x] `npm run check:geometry` passes.
- [x] `npm run check:data` passes.
- [x] `npm run build` passes.
- [x] `npm run test:e2e` passes on the production build (viewports 1920×1080, 1440×900, 1366×768, 768×1024, 390×844, 360×740).
- [x] Data pipeline reproduces the committed datasets exactly.
- [x] No secrets, credentials, `.env` files or personal data in the repository (checked with a pattern scan).
- [ ] Repository created and pushed (see `docs/DEPLOY_INSTRUCTIONS.md`).
- [ ] Deployed; address opened; pages, viewer, slider, charts and a deep link checked on the live site.
- [ ] Live address added to the README and the repository About box.
- [ ] Social preview uploaded (`docs/social-preview.png`).
- [ ] Tag `v1.0.0` created and release notes (`docs/RELEASE_NOTES_v1.0.0.md`) pasted into a GitHub release.

## Known issues to read before release

See `docs/PROJECT_STATUS.md` and the Documentation page, section "Open issues".
