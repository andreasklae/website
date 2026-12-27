# KlæbOS 97: the computer in the room

**Status, 2026-12-27: the desktop, the project programs and three games are built, on a page
of their own at `/os`, which nothing links to. Andreas tests the games next.** It moves onto the
computer in [the room](3D-ROOM-PLAN.md) after that.

## Settled with Andreas

- Made on its own page first, then put in the room.
- The feel of Windows 95/98, with our own name, logo and icons.
- Every program stands on the desktop, the browser included. Open ones are in the bar at the
  bottom. No Start menu.
- One click marks an icon blue, a double click opens it.
- The browser means one thing: back to the website.
- Each project is a program. No live sites inside windows: they may be taken down, and this
  website should not depend on anything else. Plain links out are kept.
- Going into the room: zoom out to the computer, then the browser window minimises and the
  desktop shows.
- Three games: a rocket among asteroids (the plot of the 3D pathfinding project), a shooter
  from KV Sortland's deck at rubber ducks and floating targets (never people or military
  boats), and an 80s driving game. No Snake.

## How it is made (`frontend/src/features/os`)

- The desktop is always 1024 x 768, the shape of the glass in the room, and is scaled.
- **A new project** is an entry in `portfolioProjects` in `src/utils/data.jsx`. It becomes a
  program by itself: `readme` (its description file) gives the story, and pictures, `video`,
  reports and links are shown when they are there. The icon comes from its `type`, unless
  `components/Icon.jsx` has one under its id.
- A game is a component given `{ active, language }`. It draws only while it is played.
- `/os?open=drive` starts with a program open.

## Open

- What the courses should be. Andreas finds sortable folders boring and would like something
  with a university theme.
- Whether the project list becomes one folder per project, shared with the flat site.
- Moving it into the room: mouse positions there go through the page's matrix, which has not
  been tried with dragging or with the games.
- Not tested: steering by hand over whole games, Safari, Firefox, reduced motion in a browser.
