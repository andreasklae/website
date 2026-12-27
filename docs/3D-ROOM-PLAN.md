# The room: a 3D version of the whole website

**Status: approved 2026-12-26. Built, reviewed and approved
2026-12-27. The rounds of review are in §8.**
Builds on the album room described in [3D-ALBUM-ROADMAP.md](3D-ALBUM-ROADMAP.md),
whose §6 holds the lighting and performance rules that still apply.

"Settled" was decided by Andreas. "Chosen" is a technical detail picked while
planning, and open to objection.

## 1. The idea

A switch in the top bar turns the flat website into a room. The flat page pulls
back until it is seen to be a browser window on a computer, on a desk, beside the
bookshelf. Clicking that browser goes back into it.

## 2. Settled

| Topic | Decision |
|---|---|
| First visit | Flat |
| Photography page, flat | The old gallery page. The albums live in the room only |
| Where | Desktop only for now. On a phone the switch is not shown |
| Top bar in the room | None |
| Moving about | Point, click, step back. See §3 |
| Lamps | One at a time, lit by where you are. Cords cannot be pulled |
| Way out | The browser on the computer. A brief message says so |
| From the middle of the room | Two things to click, the shelf and the desk, and pointing at either makes its lamp glow |
| Browser window | Same proportions as the visitor's viewport, so the change is one smooth move |
| Computer | A beige monitor on a swivel foot, after his photo, with a separate full keyboard and a screen effect. It runs [KlæbOS 01](KLABOS-PLAN.md) |
| Desk lamp | Green glass banker's lamp in polished brass, after the photo. On the right of the desk, its light spread wide rather than bright |
| Wood | Desk and bookcase share one better, slightly worn wood |
| On the desk | Résumé folder, Rolodex, thesis |
| Rolodex | One card each: email (copy button), phone, GitHub, LinkedIn, Instagram. Links open a new tab. It goes round and round |
| Thesis | Only the front cover for now. Made so pages can be turned later |
| Ship in a bottle | KV Sortland, simplified, on a moving sea. A click picks it up, the mouse turns it |
| Medal | One, on the shelf |
| Camera | A Pentax KX, after his photographs. Picked up and turned like the bottle |
| Floor | Light wood |
| Anything else | No |

## 3. Where you can be

```
flat website <-> room -> shelf -> album (as today)
                      -> desk  -> screen -> flat website
                               -> folder / Rolodex / thesis
                      -> bottle / medal, held
```

- **Room:** moonlight, both lamps out, the screen glowing. Pointing at the shelf or
  the desk makes its lamp glow faintly.
- **Shelf, desk:** arriving lights that lamp. Leaving puts it out.
- **Screen:** clicking the screen or the keyboard moves in until the screen fills
  the window with the computer's casing visible round it, and the computer is yours to
  use. Its browser goes back to the flat website. Esc or a click on the casing steps away
  and leaves it on; its power button steps away and turns the screen off.
- **Back one step:** scroll out, click empty room, or Esc. An open album is put away
  before the shelf is left.
- **Going back to flat:** the lamps go out first, then you move into the screen.

Chosen:
- The message appears on every entry, fades by itself, and comes back if someone
  presses Esc in the room view, where there is nothing further to step back to.
- The visitor's last choice, flat or room, is remembered.
- The page stays as it was while in the room, scroll position included.
- Everything clickable can also be reached with Tab and Enter.

## 4. How the parts are made

**The browser on the screen** is the live page itself, moved, not an iframe. The desktop
under it is laid on the glass the same way. See §8.

**The computer.** Its screen has a fixed, squarer shape; the browser is a window on a
plain desktop, so any viewport shape fits, and the later operating system has a place.
An original design, not a copy of a real product.

**The screen effect** (curved glass, scan lines, glow) stands still. A flicker would
force the room to redraw forever, which is what made the album slow.

**The lamps.** Only one is lit at a time, so one shadow-casting lamp is paid for. The
light goes out before the other comes on. In code there is a single light, and it
changes places in the dark: `room/components/LampLight.jsx`.

**The bottle.** Painted glass: edge shine and a highlight. Real refraction draws the
scene twice.

**KV Sortland,** from photos of her and her sister ship KV Bergen:
- about 93 m long and 16 m wide, light grey, "KYSTVAKT" and "W342" on the side
- bow raking far forward over the water, with a dark rim, and a bulb at the waterline
- wheelhouse forward of the middle, windows all round, lattice mast, white radar domes
- a large opening in the side with a small boat (yellow on Sortland)
- separate funnel, long low working deck aft with rails and a crane
- the deck gun on the foredeck: his CV says gunner

Sources: [KV Sortland 2010](https://commons.wikimedia.org/wiki/File:KV_Sortland_2010.jpg),
[KV Bergen, Lysekil](https://commons.wikimedia.org/wiki/File:KV_Bergen_W341_in_Lysekil.jpg),
[KV Bergen, Horten](https://commons.wikimedia.org/wiki/File:Coast_Guard_Vessel_KV_Bergen_in_Horten,_starboard_side.JPG),
[Navypedia](https://navypedia.org/ships/norway/no_cg_barentshav.htm) (93.2 x 16.6 m;
[Global Military](https://www.globalmilitary.net/ships/barentshav) says 92 x 16).
Used to look at, not shipped with the site.

**The medal.** Gold, a red ribbon with a white, blue and white stripe down the
middle, a slotted bar, raised "NORGESMESTER" along the top, laurel on both sides, and
the federation's plate, whose mark is traced from the logo on
[gymogturn.no](https://gymogturn.no/assets/logo-ngtf.png), read 2026-12-26. *(Corrected 2026-12-26: this said the bottom line was left out as unreadable.
Better photographs from Andreas show it: NORGES GYMNASTIKK- OG TURNFORBUND.)*
The plate is glossy white enamel, its rule and letters blackened metal.

**The thesis cover** is the thesis's own front page, marked as a draft, as read
2026-12-26: "The Wrong Question", "Agent Productivity as an Infrastructure Problem",
Andreas Klæboe, Department of Informatics, University of Oslo, in collaboration with
Simula Research Laboratory, supervisors Shaukat Ali and Tor Skeie, "60-credit master's
thesis — June 2027 (draft)". The title can change until it is handed in; compare with
the current front page before publishing. Andreas is fine with
the title and names on it, and may hold back deploying until the thesis is out.

**Picking things up.** One mechanism for all of it: `room/components/Holdable.jsx`. A
thing is modelled as it is held, `rest` says how it lies when it is not, and `lib/things.js`
says where it belongs and what it is called. In the hand it has a light of its own
(`Hand.jsx`), since it is well away from the lamp, and the room behind it goes darker.

**The résumé** is typeset from the same Markdown the PDFs are made from
(`lib/cvPages.js`), so the folder always holds the current CV.
**The cards** repeat what the CV and the footer say, and a test fails if they differ.

## 5. What must stay true

Measured on the same Mac, against the album room on 2026-12-26:
- 0 redraws at rest, in every view
- about 60 fps when moving (17.6-18.4 ms a frame while pages turn today)
- no post-processing, no blur over the scene, one shadow-casting lamp at a time
- flat visitors download none of it; loading starts when the switch is pointed at
- all album tests keep passing

If it gets heavy, the desk lamp's shadows are simplified first.

## 6. Order of work

Each step is shown before the next begins.

1. The switch and the move between page and screen, with a plain desk and computer
2. Moving about, the two lamps, the message
3. The real desk, computer, keyboard and lamp, and the new wood
4. Folder, Rolodex, thesis
5. Bottle and medals
6. Performance, Norwegian, reduced motion, keyboard use, tests

## 7. Later, not now

Keys that move as you type (the
keyboard is built with separate keys for it); the thesis pages; a phone on the desk
for visitors on phones.

## 8. Built so far

**Step 1, 2026-12-26.** Code in `frontend/src/features/room`, tests in
`frontend/scripts/room`. How it works: `lib/screen.js` and `lib/stage.js`.

- The live page is used, not an iframe. It is laid on the screen with a CSS matrix, and
  the canvas on top of it has a hole where the browser is. Nothing loads twice, the
  scroll position is kept, and the page lands on itself to within 0.01 px.
- Walking to the shelf and back, its lamp following you, and the message were part of
  step 2. They came along because the albums could not be reached without them.
- Measured on the same Mac, 1440x860, development server: 2.2 s from click to movement
  on a cold start; moving 16.7 ms a frame (95th percentile 18 going in, 24 coming out);
  0 redraws at rest. One pause of up to 0.35 s as the page is lifted off, before it has
  visibly moved.
- Frosted glass is switched off in the room. Left on, the move ran at 37 fps.
- Two things have to agree on the page's shape: the page and its frame on the glass.
  Both read `pageAspect()` in the same frame; read at render time, the frame lagged a
  resize and left black strips.
- Not tested: Safari, Firefox, Windows, reduced motion, Norwegian text.

**Step 2, 2026-12-26.** The desk, the close-up of the screen, and the green lamp.

- Places and steps back are in `lib/store.js`; poses in `CameraRig.jsx`. Scrolling out
  is a step back, scrolling in goes to what is pointed at. One flick is one step
  (`lib/wheel.js`).
- From the shelf you can click the desk and the other way round, without stepping back.
- In the room view, clicking the browser goes straight back to the website, as the
  message says. Anywhere else on the desk walks there. At the desk, the same click
  comes closer, and the next one leaves. *(Changed 2026-12-26 by Andreas: from the middle
  of the room the computer is part of the desk, and a click on it walks there.)*
- The green lamp was modelled now rather than in step 3, because its light depends on
  its shape. Its shade casts no shadow: where it cuts the light is calculated. Its stem
  and chain cast none either, since that close to the bulb they only speckled.
- Measured as in step 1: walking 16.7 ms a frame (95th percentile 19 to 24), 0 redraws
  at rest in every place, back on the website 1.8 s after clicking from the close-up.
- Its two flaws, facets on the computer's bevel and the film camera glowing in the dark,
  were fixed in step 3.

**Steps 3 to 6, 2026-12-26.** The monitor, the desk, the wood, and everything on it.

- The desk grew to 165 x 80 cm to fit it all: folder and thesis to the left, monitor in
  the middle, cards and lamp to the right. The lamp stands level with the monitor's face,
  so that its light gets past to the papers. A test keeps things from overlapping.
- The bookcase is 24 cm wider, for the bottle, the medal and the camera beside the albums.
  That is the best lit shelf.
- The lamp's spread: it is 5 cm taller, cuts off wider, and its light falls off with
  distance to the power 1.35 rather than 2, standing in for what the pale lining and the
  desk pass on. Brightness under it is as before.
- The wood is grown from bent growth rings in a worker (`album3d/lib/timber.js`); a coarse
  piece is there at once. Edges are worn pale by the geometry, and the desk top has its own
  sheet of rings, ink and scratches (`room/lib/wear.js`).
- KV Sortland's sides are painted and the rest is shape (`lib/ship.js`). The small boat's
  opening is on the starboard side only: no photograph used shows the port side.
- Everything can be reached with Tab and Enter (`Places.jsx`). With reduced motion you are
  simply there instead of travelling.
- Measured on the same Mac, 1440x860. Production build: about 2 s from click to movement,
  once 1.4 s. Development build: moving 16.7 to 17.8 ms a frame (95th percentile 17 to
  21) in every view and with things in the hand; 0 redraws at rest.
- What cost most and was changed: thousands of small canvas rectangles for the medals'
  sandblasting (0.4 s each side), three's general edge smoothing on moulded shapes
  (replaced by `lib/solids.js`), and the wallpaper's material being built as it arrived,
  which stopped the room for 0.4 s on the way in.
- Not tested: Safari, Firefox, Windows, a screen reader.

**First review, 2026-12-26.**

- The shelf could not be clicked, and after putting something back nothing near it could.
  One cause: the shade behind a held thing (`Hand.jsx`) is invisible the rest of the time,
  but three.js still tests invisible meshes for clicks. It now only takes them while
  something is held. The tests in `scripts/room` do not cover clicks; they were tried in
  the browser with the mouse.
- The cards go round: `leaf` counts on past the last card, and `behind()` in
  `lib/cardIndex.js` gives each its place. A card changes from the front pile to the back
  one while it is hidden among the blank ones.
- The camera is a Pentax KX at its real size (`lib/pentax.js`, in millimetres). The serial numbers in the photographs were left out.
- The floor is pale oak herringbone (`album3d/lib/parquet.js`), every block sawn from the
  same grown wood as the furniture, in lighter colours. Its fine version is made in the worker.
- Speed: compared with the version before by letting the two take turns over the same 14
  seconds, 50.7 against 52.4 ms a frame (median) and 15.3 against 16.7 (best tenth): no
  slower. The Mac was busy with other things, so the numbers themselves say little. Compare
  versions this way: measured one after the other, the same scene gave anything from 11 to 54 ms.

**Second review, 2026-12-26.**

- The albums part 0.52 to the right, which went into the bottle. The bookcase is 10 cm wider
  and what stands beside the albums has moved (`BESIDE` in `album3d/lib/room.js`). A test
  keeps the bottle out of their way.
- Shadows of things that had been picked up never came back. `Holdable.jsx` noted whether a
  mesh throws one only after switching it off (`near && (x ??= ...)` skips the `??=` when
  `near` is false). It was so for everything that can be held, not only the medal.
- The medal's own shadow was a ring, because its front faces the lamp and shadows are drawn
  from the sides that face away: now the back throws it. It also hung far out from the back
  of the case, so its shadow landed far to the left. It hangs on a rail on the back now.
- The sea is one sum of waves, in the shader for the water and in JavaScript for the ship
  (`lib/ocean.js`). It runs while the bottle is held or pointed at and stops 2.6 s after.
  Running always would mean redrawing the room for ever, which is what was slow at first.
  Held: 16.7 ms a frame (median), 28 at the 95th percentile, development build; 0 redraws after.
- With reduced motion the sea stands still.

**Third review, 2026-12-27.** Happy with the room. In a narrow window its ends were cut off:
the camera had a furthest distance, and the framing took no account of the desk standing
nearer than the bookcase. `roomStand` in `lib/desk.js` now solves both ends at their own
depth for any window, and a test projects them with the mouse in every corner. The room is
60 deep so that there is somewhere to stand.

**KlæbOS on the computer, 2026-12-27.** Andreas approved the speed of the move the day before;
the way in is now in parts.

- In: the page pulls back until the monitor is seen round it (1.7 s), stands a moment, goes
  down into the bar like any window (0.3 s), and then you step back into the room. Out: the
  browser comes up while the lamp goes out, and you move into it.
- The desktop is plain DOM under the canvas, with a matrix of its own (`lib/computer.js`,
  `components/Machine.jsx`). The page and its window's frame are placed by the same numbers in
  the same frame, so they stay together on the way down.
- Close up, the canvas lets the mouse through to the desktop, and the view stands still:
  dragging windows and aiming in the games work, and the room is redrawn 0 times while a game
  runs at 60 frames a second. Programs run only while you are at the computer.
- A program that has its own use for Esc says so with `preventDefault`; otherwise it steps away.
- Turned off, the picture falls in and the computer's name bounces about a black screen. That is
  two CSS animations of transforms, so the room is not redrawn. It stands still while you are at the shelf. Coming up to it wakes it.
- Not tested: Safari, Firefox, Windows.

**Fourth review, 2026-12-27.** The picture was larger than the opening it is seen through and lost
six pixels on every side. The opening is now made from the picture's own measure, with a dark rim
of glass between (`RIM` in `lib/screen.js`). The browser is given a smaller size on its way to the
bar rather than being scaled, and the page in it fades before it is squeezed.

**Before publishing, 2026-12-27.** Andreas tried it all in Safari, and it works. That replaces
"Not tested: Safari" above. Firefox, Windows and a screen reader are still untried. The website is
[in English only](NORWEGIAN.md) now, and the switch is a square and a cube. The back of the camera
was modelled without a photograph.
