# Hosting evaluation

Compared on the criteria set for this project. The site is a static single-page app: no server code, no database, no secrets. The 3D viewer runs entirely in the visitor's browser (WebGL), so any static host can serve it. The differences are in plan rules, deployment workflow and maintenance.

| Criterion | GitHub Pages | Vercel | Netlify |
|---|---|---|---|
| 3D viewer compatibility | Works (static files) | Works | Works |
| Build requirement | GitHub Actions workflow in this repo (`deploy-pages.yml`), needs `BASE_PATH` for a project page | Detects Vite, runs `npm run build`; `vercel.json` included | Reads `netlify.toml`, runs `npm run build` |
| Private repository | Only on paid GitHub plans; free plans need a public repo | Yes, if the repository belongs to a *personal* account on the free Hobby plan; private organisation repositories need a paid Vercel plan | Supported on its free tier (terms not re-checked in this review) |
| Free-plan use | Public repositories; not for commercial sites | Hobby plan is for personal, non-commercial use | Free tier exists (terms not re-checked) |
| SPA deep links (`/power`) | Needs the `404.html` trick (done by `scripts/postbuild.mjs`) | Rewrite in `vercel.json` | Redirect in `netlify.toml` |
| Preview deployments for branches | Not by default | Automatic per branch and pull request | Automatic (deploy previews) |
| Performance | Global CDN, fine for a static site | Global CDN, immutable caching headers configured | Global CDN |
| Custom domain | Supported | Supported | Supported |
| Ease of maintenance | One more workflow to maintain | Lowest: connect once, deploys on every push to `main` | Similar to Vercel |

## Recommendation: Vercel

1. The repository is meant to stay private until the owner approves release. Vercel can deploy a private repository on the free plan when it sits in a personal GitHub account; GitHub Pages cannot do that on a free plan.
2. It needs the least setup for a beginner: import the repository, accept the detected Vite settings, deploy.
3. Pushes to `main` deploy to production and other branches get preview URLs, which suits a project that will be revised after review.
4. The included `vercel.json` handles SPA routing and long-lived caching of hashed assets.

Conditions and caveats:

- Create the repository under a **personal** GitHub account, not an organisation, to stay on the free plan with a private repository.
- The free Hobby plan is for personal, non-commercial use. A non-commercial research site fits that today; if the use changes, check the terms.
- Plan rules change. Check the current GitHub and Vercel plan pages before relying on this table. This review checked the GitHub Pages and Vercel Hobby terms in December 2026 and did not re-check Netlify's.

## Fallbacks

- **GitHub Pages**: make the repository public (only after the owner has approved release of everything in it), then enable *Settings, Pages, Source: GitHub Actions*. The workflow builds with `BASE_PATH=/<repository-name>/`.
- **Netlify**: import the repository; the build command and publish directory come from `netlify.toml`.

## Status

No deployment has been made. A live URL will be recorded in the README only after a deployment succeeds and the address has been opened and checked.
