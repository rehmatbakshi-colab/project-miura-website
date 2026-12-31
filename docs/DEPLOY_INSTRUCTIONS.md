# Create the repository and deploy the site

The repository has been prepared locally with its history (branch `main`, plus `develop`). It has **not** been pushed anywhere, no GitHub repository exists yet, and nothing is deployed. These are the steps to do that. Nothing here makes anything public.

You need: a GitHub account (a personal account, see the hosting evaluation), Git installed, and the unzipped project folder.

## A. Create the private GitHub repository

1. Go to https://github.com/new while signed in to your **personal** account.
2. *Owner*: your personal account. *Repository name*: `project-miura-website`.
3. *Description*: `PROJECT MIURA: interactive engineering study of a Miura-ori deployable array for 3U CubeSats (concept study, calculation only).`
4. Choose **Private**.
5. Leave "Add a README", "Add .gitignore" and "Choose a licence" **unticked**: the project already has them.
6. Click **Create repository**. Copy the repository address shown (`https://github.com/<you>/project-miura-website.git`).

## B. Push the prepared project

7. Open a terminal in the project folder (the one containing `package.json`).
8. Check the history is there: `git log --oneline` should list several commits.
9. Link and push (replace the address with yours):
   ```
   git remote add origin https://github.com/<you>/project-miura-website.git
   git push -u origin main
   git push origin develop
   ```
   If your computer asks for a password, use a GitHub personal access token or sign in through the GitHub sign-in window; do not type your account password into scripts.
10. Refresh the repository page: the README and screenshots should show.

## C. Set the repository details

11. On the repository page, click the gear next to **About**. Paste the description above. Add topics: `origami`, `miura-ori`, `cubesat`, `deployable-structures`, `aerospace-engineering`, `threejs`, `react`, `typescript`. Click **Save changes**.
12. Social preview: **Settings, General, Social preview, Edit, Upload an image**, and choose `docs/social-preview.png` from the project folder.

## D. Deploy with Vercel (recommended)

13. Go to https://vercel.com and choose **Sign up, Continue with GitHub**. Choose the **Hobby** plan (personal use).
14. Click **Add New, Project**. If the repository is not listed, click **Adjust GitHub App Permissions** and allow access to `project-miura-website` only.
15. Click **Import** next to `project-miura-website`.
16. Leave the settings as detected: Framework *Vite*, Build command `npm run build`, Output directory `dist`. Do **not** add environment variables (none are needed).
17. Click **Deploy**. It takes about a minute.
18. When it finishes, open the address Vercel shows (like `project-miura-website.vercel.app`).
19. Check it before you share it: the home page loads, the 3D model appears and the slider moves it, `/power` opens when typed directly in the address bar, and the console (press F12) shows no red errors.
20. Every later push to `main` redeploys automatically. Other branches get preview addresses.

Optional: **Settings, Domains** in Vercel adds a custom domain.

## E. Alternative: GitHub Pages (public repository only, on a free plan)

Only do this after you have approved publishing everything in the repository (see `docs/RELEASE_CHECKLIST.md`).

21. **Settings, General**, scroll to **Danger Zone, Change visibility, Make public**. Confirm.
22. **Settings, Pages, Build and deployment, Source: GitHub Actions**.
23. **Actions** tab, choose **Deploy to GitHub Pages**, **Run workflow**. The address will be `https://<you>.github.io/project-miura-website/`.

## F. After the site is live

24. Put the verified address in `README.md` (the two places marked "Not deployed yet") and in the repository's About box, then commit and push.
25. Tell me the address if you would like it tested from outside.

## If something goes wrong

- *Vercel says it cannot deploy a private repository from an organisation*: move the repository to your personal account, or upgrade Vercel, or use the public Pages route.
- *Blank page or 404 on a deep link on GitHub Pages*: the workflow sets the base path; make sure you ran the workflow, not a build with a different path.
- *Build fails*: open the build log; run `npm ci && npm run build` locally to see the same error.
