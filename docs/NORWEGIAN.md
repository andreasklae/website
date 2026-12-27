# The Norwegian website, archived

Since 2026-12-27 the website is in English only, by Andreas's wish. The Norwegian was put away,
not deleted. The CV is still in both languages.

**To bring it back:** in `frontend/src/contexts/LanguageContext.jsx`, change `LANGUAGES` from
`['en']` to `['en', 'no']`. The toggle in the top bar returns, and so does all the text.

Where the Norwegian is, each beside its English:

- `no:` in the components and pages under `frontend/src`, and in `src/utils/data.jsx`
- `"no":` in `frontend/public/content` (courses, photo stories, albums, `cv.json`)
- "Description (no)" in the project folders under `frontend/public/portfolio`

A text without a `no` shows its English, so what is written from now on needs only English. If
the Norwegian returns, look for texts that lack it. KlæbOS, the computer in the room, has never
had a Norwegian version since it became KlæbOS 01.
