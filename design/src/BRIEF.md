# Drawing brief: scenes for "Hibi", a personal planner

Hibi's Today page has an illustrated scene. Someone travels through it and moves one stop each time a task gets done.
There are three scenes in one shared style: A hill road (done, your example), B fort trek, C night train.
You draw ONE of them as code (SVG), in one file. The owner judges by looks first, so the picture has to be beautiful, not just correct.

Folder: `design/src/`

## Read first (in this order)
1. `scenes/road.mjs`: the working example. Same exports, same structure.
2. `lib.mjs`: drawing helpers (`P` straight shape, `S` smooth curve, `jag` rough rock edges, `roundTree`, `pine`, `bush`, `blossom`, `tuft`, `cloud`, `mist`, `stars`) and the re-lighting.
3. `times.mjs`: the four times of day. `kit.js`: browser helpers for `mount`. `scene.css`: shared animation classes.
4. Look at `shots/road-sheet.png` and `shots/road-wide-evening.png` with the Read tool to see the style.

## The contract: `scenes/<id>.mjs` exports
- `meta`: `{ id, name, goal, unit, end }`, e.g. `{ id: "road", name: "Hill road", goal: "to the sea", unit: "stop", end: "You're at the sea. Day done." }`
- `ART`: `{ x: -700, y: -440, w: 2800, h: 1440 }`. EVERYTHING inside this box must be painted, edge to edge: sky above, ground below, land on both sides. Wide windows show nearly all of it; side panels cover parts.
- `FOCUS`: the box that holds the whole route plus its start and goal (in drawing units). It should sit around x 0..1500.
- `materials`: `name: [day colour, depth, keep?]`. depth 0 = near, 1 = far and lost in haze. keep 0..1 = holds its colour at night (traveller, flags, signs). Each material gives three CSS variables: `--name` (base), `--name-l` (sunlit side), `--name-d` (shaded side). Never write a fixed colour for anything the light should touch.
- `times`: extra variables per time: always `sunx`, `suny` (px strings: where the sun or moon sits), plus overrides when a colour comes out wrong at that time (e.g. water that should mirror the sky).
- `art()`: returns the static SVG markup (no `<svg>` tag). Gradient/clip ids start with `U-` (they are made unique later). It contains empty groups `data-id="stops"` and `data-id="mover"` at the right depth, and one path `data-id="route"`.
- `css`: animations and states. Every selector starts with `.sc-<id>`. `.sc-<id>.arrived` = all tasks done. Lamps use `opacity: var(--lampO)`, stars `var(--starsO)`.
- `mount(svg, n, kit)`: runs in the browser and must be self-contained (only `svg`, `n`, `kit`, no imports, no outer names). It clears its groups first (it can be called again with another n, from 3 to 12), places n stops, and returns `{ stops, place(len, moving), point(len), done?(k) }`. `stops` has n+1 lengths along the route: index 0 = start, index n = goal. Each stop marker has `data-stop="i"` (1..n); the page adds class `done` to it when i tasks are done.
- `place` must look right at every point in between, not only at the stops.

## Style (all three must look like one family)
- Flat vector shapes with crisp edges, soft gradients, one clear light direction, layered depth with haze. Think Headspace, Alto's Odyssey, Firewatch. No outlines, no texture filters, no photo look, no emoji.
- Every solid thing has a lit side and a shaded side (`-l`, `-d`).
- Large calm areas next to small rich details. The top third stays quiet (sky): a greeting sits there. The area around the route is where the detail goes.
- No hard straight cut-offs, no floating things, nothing half-hidden by accident, no two trees exactly alike side by side.
- The traveller must read at a glance at about 40 px tall, with a clear colour against its background at all four times.
- Night must still be readable: deep blue, not black, with warm lamps and windows as the stars of the picture.
- Keep it light: under 1,400 SVG nodes and about 130 KB. No `<filter>`, no `<image>`, no `<foreignObject>`. Animate only transform and opacity.

## How to work
Look at your own work often. The loop is: edit, render, Read the PNG, fix. Do at least six rounds, and zoom in with `crop`.
```
cd design/src
node view.mjs <id> sheet                      # four times of day, a laptop window, two phone crops
node view.mjs <id> wide evening 3             # a full 1440 x 900 window, 3 tasks done
node view.mjs <id> art night 7                # the whole drawing
node view.mjs <id> crop evening 300 400 500 350   # zoom, in drawing units
node view.mjs <id> check                      # must show no missing colours, no errors, nan false, rising true
```
PNGs land in `shots/`. Only write `scenes/<id>.mjs` (and your own PNGs). Don't change the shared files; if one blocks you, work around it in your scene file and say so in your report. If you need a scratch file, prefix it with your scene id. Another helper is drawing the other scene in the same folder at the same time.
Don't download or install anything, don't open a dev server, don't touch any folder outside this one.

## Self-check before you finish
- All four times look good in `sheet`. Text-safe sky at the top left.
- Zoomed crops of the start, the middle, the goal and the traveller look clean.
- `N=3 node view.mjs <id> wide day 1` and `N=11 node view.mjs <id> wide day 6` also look right.
- `check` is clean.

## Report back (short)
The file, node count and KB, what is in the picture, anything that is not good enough yet and why, and any shared-file problem. No long prose.
