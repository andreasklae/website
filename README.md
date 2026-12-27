# Andreas Klæboe Portfolio Website

A site that highlights Andreas Klæboe's software engineering work and photography, as an ordinary website and as a 3D room. The project is a Vite powered React app with a small workspace root that hosts shared scripts, documentation, and GitHub Pages automation.

## Highlights
- Feature based routing for landing, software, and photography sections with distinct visual systems
- A 2D/3D switch (desktop only) that turns the page into a window on a computer in a room, with photo albums, a CV and a small operating system to explore
- In English. The Norwegian version is switched off but kept, see `docs/NORWEGIAN.md`; the CV is in both
- JSON driven content model for CV data, course catalog, personal copy, and per project media manifests
- Accessibility conscious UI patterns such as focus managed carousels, keyboard navigation, and reduced motion support
- GitHub Pages deployment pipeline with Git LFS support for large media files

## Tech Stack
- React 19 with React Router 7 and functional components
- Vite 7 for development tooling and builds
- Tailwind CSS plus custom glassmorphism and IDE inspired themes
- three.js through React Three Fiber for the room, downloaded only by those who go there
- Swiper for image carousels and styled components for bespoke UI states

## Repository Layout
```
website/
├── frontend/                  React application (Vite)
│   ├── public/                Static assets, JSON content, PDFs, portfolio media
│   ├── src/
│   │   ├── features/          Software, photography, the 3D room (`room`) and its computer (`os`)
│   │   ├── components/        Shared layout, navigation, and UI primitives
│   │   ├── contexts/          Language context and helpers
│   │   ├── utils/             Asset path helpers and data loaders
│   │   └── pages/             Legacy pages referenced by features
│   ├── scripts/               Photo album build, and all tests
│   └── package.json           Frontend dependencies and scripts
├── docs/                      Architecture, deployment, and how the 3D parts are made and why
├── scripts/                   CV build
├── .github/workflows/         GitHub Pages CI configuration
├── package.json               Workspace scripts that orchestrate frontend commands
└── README.md                  This document
```

## Getting Started
1. Install Node 18 or newer.
2. From the repo root run:
   ```bash
   npm run install-deps
   npm start        # or npm run dev
   ```
   The dev server runs on `http://localhost:3000` and hot reloads public assets and source files.

### Root Scripts
Application commands proxy into the `frontend` workspace:

| Command | Description |
| ------- | ----------- |
| `npm start` | Launch Vite dev server |
| `npm run dev` | Alias for `npm start` |
| `npm run build` | Create a production build in `frontend/dist` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint with the repo rules |
| `npm test` | Run the tests that need only Node |
| `npm run test:browser` | Open everything in a real browser and click through it |
| `npm run install-deps` | Install frontend dependencies |
| `npm run deploy` | Build and publish via the frontend deploy script |
| `npm run cv` | Rebuild `content/cv.json` and both CV PDFs from the CV Markdown |

### Tests

- `npm test` takes a few seconds and covers shapes, layout and rules.
- `npm run test:browser` takes a minute or two. It opens every page and every program on the
  computer, and walks through the room with the mouse. It is there for what the others cannot
  see: something that stays black, or cannot be clicked. `HEADED=1` shows the browser. It needs
  `npx playwright install chromium` once. A new program is covered by itself.

CI (`.github/workflows/checks.yml`) runs all of it on every pull request, and lint, `npm test` and
a build before every deployment. The browser test is left out there, so that an urgent fix does not
have to wait for a machine without a graphics card.

### Updating the CV

`frontend/public/docs/CV_Andreas_Klaeboe_EN.md` and `CV_Andreas_Klaeboe_NO.md` are the only
files you edit. Everything else is generated from them:

```
CV_..._EN.md ─┐
              ├─> frontend/public/content/cv.json   (rendered by the site)
CV_..._NO.md ─┘   frontend/public/docs/CV_..._*.pdf  (the downloadable CVs)
```

Run `npm run cv`, then commit the Markdown together with the regenerated JSON and PDFs. The
PDF step needs Playwright's Chromium once: `npx playwright install chromium`.

The two files must stay parallel — same sections in the same order, one `###` entry per
role, a `*dates*` line under each entry. `scripts/build-cv.mjs` fails with the file and entry
named if they drift apart, rather than emitting a half-empty CV.

The frontend `prebuild` step regenerates `cv.json` only (no browser needed), so the site can
never be deployed with CV content that disagrees with the Markdown.

## Content Architecture
- **JSON sources** in `frontend/public/content/` hold structured information such as CV entries, personal profile text, course metadata, and the photos manifest consumed by `frontend/src/utils/data.jsx`.
- **Photography highlights manifest** is generated by a custom Vite plugin (`frontend/vite.config.js`). Editing media under `frontend/public/portfolio/photography/highlights` while the dev server runs will refresh the manifest automatically; builds regenerate it before output.
- **Asset paths** go through `frontend/src/utils/paths.js` so deployments under a custom base path (set via `VITE_BASE_URL`) resolve correctly. When hosting at the root domain no extra configuration is required.
- **Documents and PDFs** live under `frontend/public/docs/` and are linked through project metadata.

## Deployment
- GitHub Pages is configured through `.github/workflows/deploy.yml`. Every push to `main` or `master` installs dependencies, runs the Vite build, and publishes `frontend/dist`.
- The workflow initializes Git LFS to ensure large binaries (PDFs, media) are available during builds.
- To test production locally run `npm run build` followed by `npm run preview`.
- Custom domains are supported via `frontend/public/CNAME`. Update `VITE_BASE_URL` if you ever deploy under a subpath, for example `VITE_BASE_URL=/website/`.

## Development Notes
- Keep JSON content as the single source of truth; React components load it at runtime which allows data tweaks without code changes.
- When adding new projects or photography stories place assets under `frontend/public/portfolio/` and update the appropriate manifest entries.
- Follow the existing feature based folder pattern (`frontend/src/features`) for large UI additions so software and photography surfaces stay isolated.
- Read `docs/3D-ROOM-PLAN.md` before working on the room and `docs/KLABOS-PLAN.md` before working on its computer.
- See `docs/ARCHITECTURE.md` for a deeper technical overview and `docs/DEPLOYMENT.md` for Pages specific guidance.

Built with React, Tailwind CSS, Swiper, and Vite.
