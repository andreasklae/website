# The room: a 3D version of the whole website

**Status: approved 2026-12-26. Step 1 is built, waiting for Andreas to look at it.**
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
| Way out | A brief message says to click the browser on the computer. No button |
| Browser window | Same proportions as the visitor's viewport, so the change is one smooth move |
| Computer | Retro, screen and computer in one, separate mechanical keyboard, a screen effect |
| Desk lamp | Green glass banker's lamp in polished brass, after the photo |
| Wood | Desk and bookcase share one better, slightly worn wood |
| On the desk | Résumé folder, Rolodex, thesis |
| Rolodex | One card each: email (copy button), phone, GitHub, LinkedIn, Instagram. Links open a new tab |
| Thesis | Only the front cover for now. Made so pages can be turned later |
| Ship in a bottle | KV Sortland, simplified. A click picks it up, the mouse turns it |
| Medals | Three, on the shelf |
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
  the window with the computer's casing visible round it. Clicking the browser goes
  back to the flat website.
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

**The browser on the screen.** The riskiest part, so it is tried first. An iframe of
the site at 1280x800 was tested over the running room on 2026-12-26: it loaded in
182 ms, stayed sharp and scrolled, and caused no redraws at rest. Not tested: placing
it in the scene, or the moment of change. Preferred if it works: move the live page
itself, so nothing is loaded twice. The iframe is the fallback. It needs a mode
without the switch, so a room can never open inside the room.

**The computer.** Its screen has a fixed, squarer shape; the browser is a window on a
plain desktop, so any viewport shape fits, and the later operating system has a place.
An original design, not a copy of a real product.

**The screen effect** (curved glass, scan lines, glow) stands still. A flicker would
force the room to redraw forever, which is what made the album slow.

**The lamps.** Only one is lit at a time, so one shadow-casting lamp is paid for. The
light goes out before the other comes on. `roomLight.js` holds one lamp's values and
knows only the bookcase; both must be widened to the desk.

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

**The medals.** Gold, a red ribbon with a white, blue and white stripe down the
middle, a slotted bar, raised "NORGESMESTER" along the top, laurel on both sides, and
the federation's plate with "N.G.T.F.". The line along the bottom edge is left out:
it cannot be read in the photo.

**The thesis cover** is the thesis's own front page, marked as a draft, as read
2026-12-26: "The Wrong Question", "Agent Productivity as an Infrastructure Problem",
Andreas Klæboe, Department of Informatics, University of Oslo, in collaboration with
Simula Research Laboratory, supervisors Shaukat Ali and Tor Skeie, "60-credit master's
thesis — June 2027 (draft)". The title can change until it is handed in; compare with
the current front page before publishing. Andreas is fine with
the title and names on it, and may hold back deploying until the thesis is out.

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

The computer's own operating system with programs; keys that move as you type (the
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
