# KlæbOS 01: the computer in the room

**Status, 2026-12-27: it runs on the computer in [the room](3D-ROOM-PLAN.md), with a folder of
projects, VærSmart, the campus and three games.** Andreas has approved the programs. In
development it is also at `/os`, on a page of its own.

## Settled with Andreas

- Made on its own page first, then put in the room.
- The feel of Windows 95/98, with our own name, logo and icons. 01 for the year Andreas was born.
- English only, unlike the website.
- The mouse is an old Windows one whenever it is on the computer (`cursors/`, drawn by
  `scripts/os/cursors.mjs`).
- Every program stands on the desktop, the browser included. Open ones are in the bar at the
  bottom. No Start menu.
- One click marks an icon blue, a double click opens it.
- The browser means one thing: back to the website.
- Projects are in a folder on the desktop, each a program of its own. *(Corrected 2026-12-27:
  they first stood on the desktop itself.)* No live sites inside windows: they may be taken down, and this
  website should not depend on anything else. Plain links out are kept.
- Going into the room: zoom out to the computer, then the browser window minimises and the
  desktop shows. Every window draws down to its button in the bar (`lib/shrink.js`).
- Esc steps away and leaves it on. The power button in the bar turns the screen off.
- Three games: a rocket among asteroids (the plot of the 3D pathfinding project), a shooter
  from KV Sortland's deck at rubber ducks and floating targets (never people or military
  boats), and an 80s driving game. No Snake. A round of ducks is 30 seconds. The driving game
  was too easy: its clock now asks for 169 km/h on average at first and 191 after twenty legs
  (`pace` in `drive/route.js`), and a test drives it at three speeds.
- VærSmart is a program too, rebuilt from its Kotlin source and pictures, with invented weather
  and written advice. It asks nothing of any server, and credits the team of six by the names
  in their report. Saved places: Bærum, Oslo, Berlin, Rotterdam. Warnings are for Norway only.
- Courses are a pixel campus, grouped by subject into six buildings, with Berlin a train ride
  away.

## How it is made (`frontend/src/features/os`)

- The desktop is always 1024 x 768, the shape of the glass in the room, and is scaled.
- **A new project** is an entry in `portfolioProjects` in `src/utils/data.jsx`. It becomes a
  program by itself: `readme` (its description file) gives the story, and pictures, `video`,
  reports and links are shown when they are there. The icon comes from its `type`, unless
  `components/Icon.jsx` has one under its id.
- A program is a component given `{ active }`, listed in `lib/programs.js`. It draws only while
  it is used. A project with `program` in `data.jsx` gets a button that starts it.
- **A new course** in `courses.json` finds its building by its tags, or gets one under
  scaffolding. To choose, put its code in `programs/campus/buildings.js`.
- `/os?open=drive` starts with a program open, in development only.

## Open

- Whether the project list becomes one folder per project, shared with the flat site.
- The stops on the train to Berlin (Gothenburg, Copenhagen, Hamburg) and the look of the
  university building there are invented.
- Not tested: Safari, Firefox, touch, screen readers, VærSmart with reduced motion.
