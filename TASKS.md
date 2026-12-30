# Hibi tasks

The one list of what is next. Every Claude account and every computer uses this file.

## How it works

- **Order matters.** The top open task is next, unless the owner says otherwise.
- **Starting one:** write `Doing: <branch name>` after it and push the branch early, so nobody else starts the same thing.
- **Done:** tick it, add the date, and move it to **Done**, in the same pull request as the work.
- **New task:** put it where it belongs in the order, even above the ones already here.
- **Not wanted any more:** move it to **Dropped** with a few words why. Don't just delete it.
- One task, one branch, one pull request.
- This list is public. No names, money, health or job details here.

## Now

- [ ] **Try everything on a real phone,** on https://hibi.huhharshal.com: the pages, Settings, the add form, photos on the Vision board. So far it was tested in Chrome and in Safari's engine, on a computer.

## Next

- [ ] (Doing: `feature/round-2`) **Build round 2**: Work, Savings, Bills, Budget, Reminders and Connected, as drawn in `design/round2.html`. It holds the twelve small things of `fix/small-things` too.
- [ ] **Connect it for real**, after round 2 is live: the owner's own keys for reminders, their calendar, and the apps that send something. The steps are in the README, "Connect other things".

## Later

- [ ] What is left of round 3: workouts, weight and water, own trackers, the reset, the year as a road. Draw first, then build.
- [ ] What is left of round 4: posts, projects, lists and search. Draw first, then build.
- [ ] Maybe: switch the layout "As a route" on again (`LAYOUT_ON` in `src/lib/look.ts`), and draw for it, and for "On top", what was added since.

## Done

- [x] Feature plan approved (30 Dec 2026)
- [x] Look picked: Hill road, picture all around, clean letters (30 Dec 2026)
- [x] Round 1 pages drawn and approved, with a new add form (30 Dec 2026)
- [x] Round 1 built and tested (30 Dec 2026)
- [x] Weekly backup and restoring one (30 Dec 2026)
- [x] Live at https://hibi.huhharshal.com, with the database, the planner moved over and the first backup saved (30 Dec 2026)
- [x] Settings: three pictures, the time of day, three layouts, four styles of letters, and the habits (30 Dec 2026)
- [x] A new add form, "The card", picked out of three (30 Dec 2026)
- [x] A solid bar on the phone with its own icons, and fixes on every page (30 Dec 2026)
- [x] Seven pages under More: Money, Vision board, Sleep, Walk, When did I last, The year in colours, Postcards (30 Dec 2026)
- [x] Made-up data apart from real data: `pnpm demo` (30 Dec 2026)
- [x] Fixed: a weekly event on the wrong weekday, a kept draft with its old day, a long note in Money. The browser checks of Money and Postcards no longer depend on the day (30 Dec 2026)
- [x] The rest of round 2 drawn and approved, all eleven picks as recommended (30 Dec 2026)
- [x] The traveller and every stop stay in the open beside the list, with less beach. A new undo message, large enough to read, that waits while you point at it (30 Dec 2026)
- [x] Twelve small things (30 Dec 2026):
  - Today: the tick ticks, a tap on the name opens the form.
  - Calendar opens in the view it was left in, and things at the same hour show their names.
  - "Every day but Sunday".
  - Sleep: bars wide enough for a finger.
  - Walk: a new distance counts from today on.
  - More: when the last weekly backup was made, and small copies of the photos.
  - Weekly backups keep each photo once.
  - Vision board: Ctrl or Cmd and Z takes back the last thing, on every page.
  - Money: "food 1 200" is one number. Money places and the plants of When did I last can be moved.
  - While private things are hidden, a screen reader doesn't say them either.

## Dropped

- A button that puts a downloaded file back. It would write over the whole planner, with no way back. For an empty planner there is `pnpm db:restore`.
- Walks along the old road to Kyoto. They go around an island with Hibi's own places now.
