# Hibi handoff

For anyone, or any Claude account, picking this up. Read this, then [TASKS.md](TASKS.md).

## What it is

A private planner for one person: today's list, to-dos, calendar, habits and goals, and eight smaller pages under More.
A drawn scene moves on by one stop each time something is done, and its sky follows the clock. Every feature fills itself
in or takes under ten seconds to log.

The code is public. The planner itself is not: it is locked with a passphrase, and its data lives only in the database.

## Where it stands

- **Round 1 is built:** Today, To-dos, Calendar, Habits, Goals, More and the lock page, on laptop and phone.
- **Settings are built,** in four parts: Look, Habits, Reminders and Connected. The choice is saved with the planner, so every device has it.
- **Seven pages under More are built:** Money, Vision board, Sleep, Walk, When did I last, The year in colours and Postcards. [docs/plan.md](docs/plan.md) says what each one does.
- **Round 2 is built** on the branch `feature/round-2`: Work, the parts Savings, Bills and Budget of Money, Reminders and Connected in Settings, and what of it stands on Today and in the calendar. Not live until it is merged.
- **Live since 30 December 2026** at https://hibi.huhharshal.com: Vercel, a Neon database in Singapore, and a private Blob store for the Sunday backups.
- **What is next:** [TASKS.md](TASKS.md).
- **Checked:** 691 unit tests, types, lint, a production build, and 912 browser checks in Chrome at laptop and phone size. The pages were also checked in other pictures, layouts and letters, and the phone screens in Safari's engine.
- **Not checked yet:** a real phone, and round 2 with a real Google calendar, real reminders and real senders. That needs keys of the owner: "Connect other things" in the README.

## Start on a new computer or account

1. Clone the repo, or pull the newest `main` if it is already there.
2. Follow "Run it on your computer" in [README.md](README.md). `pnpm dev` starts with an empty planner, `pnpm demo` with a made-up one.
3. Real data is only on the live site. Nothing here needs it, and the two never mix: see "Made-up data or your own" in the README.
4. To publish work you need a GitHub sign-in that may push to this repo (`gh auth login`). A push to `main` deploys by itself, so no Vercel sign-in is needed.

## Working from two places

- Pull `main` before starting. Read what changed in `TASKS.md`.
- Pick one task, write your branch name next to it, and push that branch early.
- Never have two branches on the same task or the same files at once.
- Finish with a pull request that also updates `TASKS.md`, and this file when something here is no longer true.
- Merge only when the owner says "merge". Use a merge commit.

## How the owner likes to work

- Very simple words. Numbered steps that can be copied.
- Bigger things: the whole plan and every decision in one message, with a recommended pick for each. After one "go", build without stopping.
- New pages are drawn first as a clickable page, approved, and only then built.
- Test it yourself before asking the owner to look. They judge how it looks.
- While they are trying something, keep changes uncommitted until they say "commit".
- Ask before anything goes public, costs money or deletes data. Never ask for a passphrase or key in chat.

## Decided

- Name: Hibi 日々, "day by day". Its own app at hibi.huhharshal.com, on free plans.
- Score: a streak with one free miss a week, and how much of today is done. No points, no levels.
- A day runs from 4 am to 4 am, India time. Weeks start on Monday.
- No AI inside the app. Google Calendar will be read only.
- Look: chosen in Settings. A new planner starts with Hill road, the picture all around, clean letters and the light of the clock. The lock page always has the picture all around.
- Layouts: new pages are drawn for "All around" only, in all three pictures, on laptop and phone. "As a route" is switched off in `src/lib/look.ts` (30 December 2026): it isn't in Settings, and a planner that had it shows "All around". Its code stays. "On top" can still be chosen, but gets nothing new.
- Light: by the clock in India it is morning from 5, afternoon from 11, evening from half past four and night from 7. It can be held at one of them. Sleep is always at night.
- Add form: "The card", picked out of three. What was typed in a new one stays when it is closed with a tap outside, until the end of the day. A day or a time that is tapped after that wins over the old one.
- A weekly event repeats on the weekday of its day, until other weekdays are picked.
- On a phone the bar has Today, Calendar, plus, Goals and More. To-dos and Habits are the first two on More.
- Today shows at most two lines above the list, in this order: last night's sleep, an interview tomorrow, a bill due within a week, what was left last month, a birthday, a postcard, something it is time for again.
- Money: "a day" is what is left, divided by the days left, and today counts. What repeats every month counts from the 1st.
- Savings: a normal month is the average of the last three full months. Something that came once can be left out, or the month typed by hand. Saving targets are kept apart from the savings themselves.
- Bills: one that pays itself goes on the river on its day. A place that has a monthly amount counts the bill already, so nothing is added twice.
- Work: every application is a kite, up to 130 of them. At most three people to write to a day, the longest wait first, as one row on Today. "Later" is three days.
- Google Calendar is only read. Its events stand on Today without a circle and don't count for the day.
- What another app sends never undoes what was changed in Hibi.
- Reminders show on a locked phone, so they name nothing private and no amounts.
- Vision board: photos are made small in the browser and lose the place where they were taken. They are kept in the database, with a small copy for More. The weekly backups keep each photo once, and delete it only when no kept backup needs it.
- Sleep: eight hours or more is a full moon. One night is one stretch, without naps.
- Walk: an island with 24 stops, 120 km around. A new distance for one walk counts from that day on. When did I last: "how often" is learned from the last times, or set.
- A postcard comes back after a month and after a year.
- The planner is read again when its window gets the focus, not every minute. Otherwise the database would never sleep, and that can cost money.
- Every action is a small change that can be sent twice without harm. That is what makes it work offline.
- Goal progress is simply steps done out of all steps.
- On Today, a tap on the tick ticks and a tap on the name opens the form.
- While private things are hidden they are blurred, and a screen reader says "private" in their place.
- Preview builds have no database, so a branch can never touch real data.
- The test passphrase in `.env.example` is public. The live site refuses it.

## Where things are

| What | Where |
|---|---|
| Tasks | [TASKS.md](TASKS.md) |
| All planned features | [docs/plan.md](docs/plan.md) |
| Steps and prompts, as a page | [docs/start-here.html](docs/start-here.html) |
| Round 1 pages with every part of the app, clickable | [design/round1.html](design/round1.html) |
| Round 2 pages, as approved. The app has moved on since | [design/round2.html](design/round2.html) |
| The first sketch of the pictures, layouts and letters in Settings | [design/today.html](design/today.html) |
| How to change and rebuild the first and the last of these | [design/src/README.md](design/src/README.md) |
| Rules for a new picture | [design/src/BRIEF.md](design/src/BRIEF.md) |
| Code map, checks, going online | [README.md](README.md) |

The three design pages hold a made-up day. Download them or open them from a clone: GitHub shows only their code.
