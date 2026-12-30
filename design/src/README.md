# Sources of the "Pick your Today page" page

`today.html` one folder up is built from these files. Change a file here, then rebuild.

```bash
node build.mjs "$PWD/../today.html"
```

Then test it (clicks through every picture and layout, about 15 seconds):

```bash
node test.mjs "$PWD/../today.html"
```

## The round 1 pages

`round1.html` one folder up holds every round 1 page (Today, To-dos, Calendar, Habits, Goals, More, lock screen) in the chosen look: Hill road, picture all around, clean letters. It uses the same `app.js`, plus `pages.js`, `pages.css` and `review.js`.

```bash
node build.mjs ../round1.html road round1
node test-round1.mjs "$PWD/../round1.html"
node contrast.mjs "$PWD/../round1.html" round1
```

`app.js` and `app.css` feed both pages, so rebuild and test both after changing them.

## The round 2 pages

`round2.html` one folder up holds the round 2 pages: Work, Money with Savings, Bills and Budget, and what changes on Today, Calendar, Settings and More. It stands on the app's own components and styles (`src/`), so it looks like the app of today. Its sources are in `round2/`. Run `pnpm install` once in the main folder first.

```bash
node round2/build.mjs
node round2/test.mjs                   # clicks through everything, reads every page, about 4 minutes
node round2/open.mjs <folder>          # a picture of every page, laptop and phone, filled in and on the first visit
```

`round2.html#bare&page=Savings` shows one page without the bar around it. Add `&first` for the first visit. After a change in `src/`, build and test it again: it takes over what the app does.

Run the checks one after another. Two test browsers at once slow each other down on this Mac.

| File | What it is |
|---|---|
| `scenes/road.mjs`, `fort.mjs`, `train.mjs` | The three pictures, drawn in code (SVG). Each one lists its colours once, for daytime. |
| `times.mjs`, `lib.mjs` | The light for morning, day, evening and night. They re-colour a picture, so nothing is drawn four times. |
| `kit.js`, `camera.js`, `scene.css` | Shared parts: placing the stops, following the traveller, clouds, sun and stars. |
| `app.js`, `app.css` | The Today page itself: three layouts, three letter styles, laptop and phone in one. |
| `board.html`, `board.css`, `board.js` | The picking page around it. |
| `build.mjs` | Puts everything into one file that opens without internet. |
| `view.mjs`, `ui.mjs`, `join.mjs` | Take pictures of a scene or of the page. |
| `test.mjs`, `contrast.mjs`, `perf.mjs` | Click-through test, readable-text check, smoothness check. |
| `BRIEF.md` | What a new picture must have, if another one is drawn later. |
| `fonts/` | Open fonts: Baloo 2, Nunito, Geist, Bricolage Grotesque. |

Icons (Lucide) and the test browser (playwright-core, with your own Google Chrome) come from the repo: run `pnpm install` once in the main folder.

The day in these pages is made up. Keep it that way: this repo is public.
