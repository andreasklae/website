# KlæbOS 01: the computer in the room

**Status, 2026-12-27: it runs on the computer in [the room](3D-ROOM-PLAN.md), with a folder of
projects, VærSmart, the campus and three games.** Andreas has approved the programs. In
development it is also at `/os`, on a page of its own.

## Settled with Andreas

- Made on its own page first, then put in the room.
- The feel of Windows 95/98, with our own name, logo and icons. 01 for the year Andreas was born.
- English only.
- The mouse is an old Windows one whenever it is on the computer (`cursors/`, drawn by
  `scripts/os/cursors.mjs`).
- Every program stands on the desktop, the browser included. Open ones are in the bar at the
  bottom. No Start menu.
- One click marks an icon blue, a double click opens it.
- The browser means one thing: back to the website.
- Projects are in a folder on the desktop, each a program of its own. *(Corrected 2026-12-27:
  they first stood on the desktop itself.)* No live sites inside windows: they may be taken down, and this
  website should not depend on anything else. Plain links out are kept. VærSmart does ask others
  for its weather, and has weather of its own for when they do not answer.
- Going into the room: zoom out to the computer, then the browser window minimises and the
  desktop shows. Every window draws down to its button in the bar (`lib/shrink.js`).
- Esc steps away and leaves it on. The power button in the bar turns the screen off.
- Three games: a rocket among asteroids (the plot of the 3D pathfinding project), a shooter
  from KV Sortland's deck at rubber ducks and floating targets (never people or military
  boats), and an 80s driving game. No Snake. A round of ducks is 30 seconds. The driving game
  was too easy: its clock now asks for 169 km/h on average at first and 191 after twenty legs
  (`pace` in `drive/route.js`), and a test drives it at three speeds.
- VærSmart is a program too, rebuilt from its Kotlin source and pictures, with real weather
  since 2026-12-27 (see below) and written advice. It credits the team of six by the names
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
- Not tested: Firefox, touch, screen readers, VærSmart with reduced motion. Andreas tried Safari
  2026-12-27, and it works.

## VærSmart with real weather (2026-12-27)

Andreas asked for it to work, everywhere in the world, without a server and without keys.

| What | From | Terms that matter |
|---|---|---|
| Forecast, worldwide | MET Norway, Locationforecast 2.0 | [Terms](https://api.met.no/doc/TermsOfService), read 2026-12-27 and accepted by Andreas: credit (CC BY 4.0), never ask before `Expires`, no extra headers, direct use only for low-traffic sites. Much traffic means a caching server in between. The CORS rules are "under review" there, so look again before publishing |
| Warnings, Norway only | MET Norway, MetAlerts 2.0 | The same |
| Place search, worldwide | Open-Meteo geocoding, names from GeoNames | [Free for non-commercial use](https://open-meteo.com/en/terms), under 10 000 calls a day |
| Name of the visitor's position | BigDataCloud, client-side reverse geocoding | [Only for the visitor's own, present position](https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api), asked from their browser |

- The app first asks for the position, on a welcome page as the original did. "Not now" is
  remembered. Nothing is fetched before that is answered, and positions are rounded to 0.01°.
- When a service is down: the last real forecast while it still reaches 24 hours ahead, and says
  how old it is; after that the invented weather, marked as a demo. Invented warnings only ever
  go with invented weather.
- Mr. Praktisk: `reading.js` works out the kind of weather, danger, clothing and what changes
  within 12 hours; `advice.js` joins lines from `lines/`. Each pool keeps to one subject, which
  is what lets any of them stand together, and a test sweeps the kinds of weather for
  contradictions. Haiku wrote `situations.js` and `talk.js`, read through and corrected;
  `serious.js`, about dangerous weather, was written by hand. Age and hobbies are gone.
- Not tested: a browser's real question about the position (it was stood in for), Firefox,
  and the published site's own address against these services.

## The CV as a document (2026-12-27)

`CV.doc` on the desktop opens in KlæbWord (`programs/word`): read-only, scrolled page by page,
in English or Norwegian, with the PDFs to save. It is set by `room/lib/cvPages.js`, the same as
the folder in the room, from the Markdown the PDFs are made from. Edit the Markdown, run
`npm run cv`, and all three follow.

The CV is in the fonts of Andreas's app Betty: Newsreader for headings, Instrument Sans for the
rest, both under the Open Font License (`frontend/public/fonts/licenses`). The PDFs use fixed
cuts of them in `scripts/cv-fonts`, since the variable ones end up as Type 3 in a PDF. The
styles stand in two places that have to agree: `PDF_CSS` in `scripts/build-cv.mjs` and `STYLE`
in `cvPages.js`. Page breaks can differ slightly between them.

Eight icons fill the first column of the desktop. A ninth starts the next one, under the windows.
