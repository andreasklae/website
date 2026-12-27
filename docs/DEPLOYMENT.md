# GitHub Pages Deployment Guide

## Automatic Deployment

Configured via GitHub Actions to build and deploy on push to `main`/`master`.
- Node 22, no npm cache
- First runs `checks.yml` (lint, tests, a build); if that fails, nothing is published
- Builds the Vite app from `frontend/`
- Publishes `frontend/dist` to GitHub Pages

Workflow: `.github/workflows/deploy.yml`

## Size

GitHub Pages [allows 1 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
and 10 minutes for a deployment. Measured 2026-12-27, `frontend/public` was 1.3 GB on `main` and
is 1.57 GB with the photo albums: 930 MB of full-size photographs, 378 MB of project files and
250 MB of album images. It has been let through so far, which may change without notice. The way
out is to stop publishing the full-size photographs; the flat gallery still uses them. To measure
again: `du -sh frontend/public`. Git LFS does not help: it makes the repository smaller, but the
deployment fetches the files and publishes them all the same.

## Base Path
- Development: `/` (localhost)
- Production: `/` (custom domain: https://www.andreasklaeboe.com)
- Alternate: If hosting under a subpath (e.g. `https://username.github.io/website/`), build with `VITE_BASE_URL=/website/`

Vite config uses `base: process.env.VITE_BASE_URL || '/'` so root is default.

## SPA Routing
- `frontend/public/404.html` and an inline script in `frontend/index.html` handle refresh/deep links
- React Router manages client-side routing
  - In `frontend/public/404.html`, `pathSegmentsToKeep` is set to `0` for a custom domain at root. Use `1` if hosting under a `/repo` subpath.

## Manual Commands
- Build: `npm run build`
- Preview build: `npm run preview`
- Local dev: `npm start` (or `npm run dev`)

## Custom Domain
- `frontend/public/CNAME` ensures GitHub Pages serves at `www.andreasklaeboe.com`.
- In repo Settings → Pages, set the Custom domain to `www.andreasklaeboe.com` and verify DNS.

## Troubleshooting
- If links 404 in production, ensure:
  - `vite.config.js` base is `/` (or `VITE_BASE_URL` matches your subpath)
  - All asset URLs go through `getAssetPath`
- If images/PDFs fail locally, restart dev server after config changes
- Review the Actions logs in the "Actions" tab when deployments fail
