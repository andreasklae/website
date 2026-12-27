# 3D Photo Album Portfolio — Roadmap

Branch: `feature/3d-photo-albums`

An interactive Three.js space, first made to replace `/photography`. *(Corrected 2026-12-26:
that page is the flat gallery again, and the albums are on the shelf in the room that the
2D/3D switch opens. See [3D-ROOM-PLAN.md](3D-ROOM-PLAN.md).)* Albums stand on a shelf seen
from the side; you read their spine labels, pull one out, see its cover, and it opens
into a spread-by-spread photo album.

---

## 0. Research findings (done)

Prior art actually studied, cloned into the session scratchpad under `ref/`:

| Need | Source | What we take |
|---|---|---|
| Page-turn mechanics | [`wass08/r3f-animated-book-slider-final`](https://github.com/wass08/r3f-animated-book-slider-final) | Procedural `BoxGeometry` + manual `Bone` chain + `SkinnedMesh`; per-page front/back textures on material slots 4/5; `easing.dampAngle` per bone with inside/outside/turning curve terms. This is the whole page-flip solution — adapt, don't reinvent. |
| Frame-rate stability | [`henryjeff/portfolio-website`](https://github.com/henryjeff/portfolio-website) (2.4k★) | **Baked lightmaps + `MeshBasicMaterial`.** Zero realtime lights, zero shadow maps, one texture per model. Plus: single `Time` update loop, `setPixelRatio(min(dpr, 2))`, `powerPreference: 'high-performance'`. |
| Handwriting | Google Fonts `Caveat` (titles/labels), `Homemade Apple` (postcards/memos) | Rendered to canvas textures at build/runtime, not as live DOM. |
| Stack-of-photos, postcards, spine labels | No good prebuilt component found | Built here — they are simple offset/rotated planes, the value is in the texture compositing. |

> **Correction on the reference given.** `henryjeff/portfolio-inner-site` contains no
> Three.js at all — it is the React "OS" UI rendered *inside* the CRT screen. The 3D
> scene lives in `henryjeff/portfolio-website`. That is the repo studied above, and it
> is plain three.js (not R3F) built on the Bruno Simon `Application` architecture.

**Stack versions verified against npm today:** the repo is on React 19.1.1, so
`@react-three/fiber@^9` and `@react-three/drei@^10` are required (v8/v9 peer-depend on
React 18). `three@^0.186`, `maath` for damping.

---

## 1. Reality check on the assets

| Fact | Number | Consequence |
|---|---|---|
| Photography images | 436 files, **888 MB** | Cannot be served as-is. A derivative pipeline is mandatory, not optional. |
| Orientation split | **277 portrait / 146 landscape** / 5 square | Under the "2 landscape *or* 1 portrait per page" rule, most pages hold a **single** image. Page counts will be high; the stack slot does real work absorbing the tail. |
| Chapters | 4–5 per story, galleries of 5–43 images | Only a handful of gallery images get their own slot; the rest go in the stack. |
| Stories | 4 journals + 1 global highlights album | 5 albums on the shelf. |

---

## 2. Assumptions filled in

The brief left gaps; these are the calls being made. Flagged so they are easy to overrule.

1. **"max 4 per chapter"** is read as **4 image slots per chapter = one spread**
   (2 pages × 2 landscape slots). A portrait image consumes both slots on its page.
   Slot order within a chapter: `postcard → mainImage → gallery[0…] → stack (last slot)`.
2. **"First only show the highlights"** is read as *within each album*: the story's own
   `highlights` array opens the album, before any chapter. The separate global
   highlights album on the shelf is a fifth album built from
   `content/photography-highlights.json`.
3. **Memos** accompany the highlights section. The album-opening memo is the story's
   existing `description`; the global highlights album gets an authored overview memo
   plus one memo per story. No new prose is invented where the JSON already has some.
4. **Postcard text** is the chapter's existing `text` field, trimmed to what fits a
   postcard, with a "read more" affordance for the full text.
5. Both languages (`en`/`no`) stay supported — text textures re-render on language change.
   *(Since 2026-12-27 only English is shown, see [NORWEGIAN.md](NORWEGIAN.md).)*

---

## 3. Phases

### Phase 1 — Asset pipeline *(blocking; nothing renders convincingly without it)*
- `scripts/build-album-assets.mjs` using `sharp` (devDependency).
- For every referenced image emit, EXIF-auto-oriented, into `public/albums/derived/`:
  - `thumb` 320px webp q72 — stacks, spine, shelf
  - `page` 1400px webp q80 — the in-album texture
  - `zoom` 2400px webp q82 — generated only for images that can be hover-zoomed
- Emit `public/content/albums/<id>.json`: the **compiled layout** — ordered pages, each
  with its slots, every slot carrying `{kind, src, w, h, aspect}` so the renderer never
  measures an image at runtime.
- Emit a `blurhash`/dominant-colour per image for placeholder planes.
- Wire into `vite.config.js` beside the existing highlights-manifest plugin; cache by
  source content so reruns are cheap. Derivatives are committed.

### Phase 2 — Layout compiler
- Pure, unit-testable function: story JSON → page list, implementing §2.1–2.4.
- Handles: portrait/landscape packing, postcard placement, stack overflow, odd page
  padding so every spread is complete, cover/back-cover pages.

### Phase 3 — Scene shell & performance floor
- R3F `<Canvas>` mounted at `/photography`, DPR-clamped. *(Corrected 2026-12-26: this said
  `MeshBasicMaterial` everywhere. The room is lit now, see §6.)*
- Camera rig with named states (`shelf → cover → open → zoom`) driven by `maath` damping.
- Texture manager: only current spread ±1 resident; explicit `.dispose()` on eviction.
- A stats overlay behind a `?debug` flag, removed before merge.

### Phase 4 — Shelf & spines
- Album spines side-on, label holder with `Caveat` handwritten title.
- Hover lift, click → pull out.

### Phase 5 — Cover reveal
- Rotate to face camera, thumbnail as a printed photograph (border, slight gloss),
  handwritten title. ~1.2 s hold, then open.

### Phase 6 — Pages & turning
- *(Corrected 2026-12-26: this said to port the wass08 bone/skin page. Leaves bend in
  the vertex shader instead, see §6.)* Composite each page's slots into one canvas texture
  per page face (photo borders, postcards, memos drawn in) — one texture per face keeps
  draw calls flat.

### Phase 7 — Interactions
- Hover-zoom on an image (swap to `zoom` derivative on demand).
- The stack: offset/rotated siblings visibly peeking out; hover sifts through.
- Nav buttons: back / forward / put the album away.

### Phase 8 — Polish & integration
- Loading state, reduced-motion and no-WebGL fallbacks (keep the current page as the
  fallback route), mobile behaviour, `npm run build` clean, Lighthouse pass.

---

## 4. Risks

- **Texture memory** is the top risk. 1400px webp ≈ 7.8 MB decompressed in VRAM each;
  a resident budget of ~12 faces is the design constraint. Phase 3 must prove this
  before Phase 6 builds on it.
- **Portrait-heavy set** means long albums — the stack slot and page-skip navigation
  matter more than they first appear.
- **888 MB in `public/`** already ships to GitHub Pages; the derivative pipeline should
  eventually let the originals stop being deployed. Out of scope here, worth raising.

---

## 5. Progress

- [x] Phase 0 — Research
- [x] Phase 1 — Asset pipeline *(428 images, 295 MB of derivatives, ~75 s cold / instant cached)*
- [x] Phase 2 — Layout compiler *(5 tests, 100% image coverage verified)*
- [x] Phase 3 — Scene shell & perf floor *(fit-solving camera rig, texture residency, lazy 3D chunk)*
- [x] Phase 4 — Shelf & spines *(cloth boards, brass label holders, two-line handwritten titles)*
- [x] Phase 5 — Cover reveal *(motion checked in a live browser 2026-12-26)*
- [x] Phase 6 — Pages & turning *(bent in the vertex shader since the second pass, see §6)*
- [~] Phase 7 — Interactions *(hover-zoom, stack sifting, nav wired; checked in a live desktop browser 2026-12-26; touch is not)*
- [~] Phase 8 — Polish & integration *(code-split, WebGL fallback, reduced motion done; checked at phone size only, never on a real phone)*

---

## 6. Second pass: light, and what it costs *(2026-12-26)*

The first version redrew the scene for as long as the page was open. Measured on an
8 GB M2 at 1440×860 with nothing moving: 31 redraws a second of 2858×1720 pixels,
408 draw calls, 100 textures. That was the machine's limit, spent on a still picture.

Rules that replace §0's "no realtime lights, no shadow maps" and Phase 6's bones:

- **Nothing is drawn unless something moved.** `frameloop="demand"`; a component calls
  `useMotion` (`lib/motion.js`) and returns true while it still has somewhere to go. The
  lamp's shadow map is kept between frames too, and redrawn only by what casts one.
- **A shut book is five meshes.** Leaves bend in the vertex shader (`lib/leafMaterial.js`),
  not on 27 bones each, and only the four round the open spread are separate; the rest are
  a solid block. The curve is in `lib/bookShape.js` and cannot pass through a page.
- **Static things are one mesh each**: the bookcase, the other books.
- **The canvas is only resized at rest.** Resizing took up to 150 ms.
- **No `backdrop-filter` over the canvas** (`.over-scene` in `index.css`). Eighteen
  frosted buttons were enough to miss every other frame.
- **Realism goes in materials, not passes.** Soft shadows, the lamp's dome and the shade
  inside the case are in `lib/roomLight.js`. There is no post-processing.
- **A photograph lying still is the image file exactly.** Only its page is lit.

After: 0 redraws at rest, 16.7 ms a frame moving (17.6–18.4 while pages turn), 51–60 draw calls (147–210 in frames that redraw the shadows: picking up, turning), 31–43 textures.
Measured in one browser on one machine; no phone has been measured.

The image cache also went by modification time, which git resets at every checkout, so each
new clone re-encoded all 428 photographs. It goes by content now.

### The wall *(2026-12-26)*

The tapestry was an 811-pixel-high photograph enlarged about four times on screen. It is
now a drawing in code, after that hanging: `lib/verdure/`.

- `verdure.js` is the scene, `foliage.js`, `landscape.js` and `birds.js` what it is made
  of, `brush.js` the hatching. Units are 2500 × 1000 to one repeat.
- **The repeat is not a special case.** Each element says how far it reaches, and anything
  over the edge is painted again on the other side (`Cartoon.paint`). The oaks stand
  across the join on purpose. It carries on round both corners of the room.
- `weave.js` paints it in strips in a worker, fades it to the original's colours (compared
  by tenths of brightness) and packs it as BC1 (`bc1.js`): 10240 × 4096 in 28 MB of
  graphics memory, where plain colour would take 220.
- Without that format (most phones) it is 3200 × 1280 in plain colour.
- A coarse one goes up first and the fine one replaces it, because the fine one takes
  about eight seconds on an M2, in the worker.
- Edges stepped thread by thread were tried and taken out: up close it looked pixelated.

The original image is in git history: `frontend/public/textures/wall-tapestry.webp`.

From the console in dev: `__album.motion.rate = 0.1` for slow motion, `0.0001` to freeze.

---

## 7. Verification note

*(Corrected 2026-12-26: motion has since been checked in a visible desktop browser; see §6. A real phone has not.)*

Page compositing was verified by painting real album faces to canvas and
inspecting them: cover, memo, postcard, printed photos, and the stack all
render as intended. The **animated 3D flow could not be verified in this
session** — the automated browser pane reports `document.hidden === true`, so
`requestAnimationFrame` never fires and the render loop is suspended. Static
renders are correct; the shelf-to-cover-to-open transitions, page turning,
and hover-zoom need a real visible browser (`npm run dev`, then the 3D switch and the shelf).
