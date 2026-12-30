# Hibi 日々

A private planner for one person: today's list, to-dos, calendar, habits and goals, over a drawn picture
where someone moves on as things get done. The sky follows the clock, or stays at the time of day you pick.
Three pictures, two layouts and four styles of letters can be chosen in Settings. Under More are money with
bills and savings, work, sleep, walks around an island, a vision board, the year in colours, postcards from old days, and when you last did something.

**Live:** https://hibi.huhharshal.com (locked with a passphrase)

| Read this | For |
|---|---|
| [HANDOFF.md](HANDOFF.md) | Where things stand, what was decided, how to work on it. Start here. |
| [TASKS.md](TASKS.md) | What is next, what is being done, what is finished |
| [docs/plan.md](docs/plan.md) | Every planned feature, in four rounds |
| [docs/start-here.html](docs/start-here.html) | Steps and prompts for a new Claude account or computer. Download it or open it from a clone. |
| [design/round1.html](design/round1.html), [design/round2.html](design/round2.html), [design/today.html](design/today.html) | The clickable design pages. Open them in a browser from a clone. |

## Run it on your computer

Needs Node 24 or newer, pnpm, and Docker (or OrbStack).

1. `pnpm install`
2. `cp .env.example .env.local`
3. `pnpm db:up` (Postgres in Docker, port 54330)
4. `pnpm db:migrate`
5. `pnpm db:starter` (optional: fills an empty planner from `data/starter.json`; copy `data/starter.example.json` to start one)
6. `pnpm dev`, then open http://localhost:3010

The passphrase for local use is written in `.env.example`. To use your own: `pnpm auth:hash --local`.

## Made-up data or your own

| Command | Shows | Address |
|---|---|---|
| `pnpm demo` | a made-up planner with a year behind it, filled in again at every start | http://localhost:3020 |
| `pnpm dev` | the planner in `DATABASE_URL` | http://localhost:3010 |

For `pnpm demo`, steps 1 to 3 above are enough.

The switch is one setting, `HIBI_DATA=demo`, read in one place: `src/db/client.ts`. The made-up planner has a database
of its own (`hibi_demo`), so nothing done there touches yours, and More says that it is made up. The live site always
shows the real one. The app itself holds no data: the made-up planner is written in `e2e/fill.mts` and
`e2e/fill-more.mts`, and the checks use it too.

## Put it online

Vercel builds every push to `main`. The project needs, for Production:

| Name | What | How |
|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Postgres | the Neon integration (free plan, Singapore) |
| `PASSPHRASE_HASH` | the scrambled passphrase | `pnpm auth:hash --vercel` |
| `SESSION_SECRET` | signs the sign-in cookie | `pnpm auth:secret --vercel` |
| `CRON_SECRET` | lets only Vercel start the weekly backup and the nightly plan of reminders | any long random text |
| `BLOB_READ_WRITE_TOKEN` | private storage for backups | a private Blob store |

A backup is saved every Sunday, early morning in India, and the last 26 are kept. The More page says when the last one was
made. In the Blob store they lie in `backups/`, and the photos of all of them once in `backups/photos/`. To bring one back
into an empty planner: `pnpm db:restore <file>`. A weekly copy also needs its folder `photos` beside it; a file from
"Download everything" has them inside. Preview builds have no database on purpose, so they can never touch real data.

## Connect other things

All of this is optional. Without it Hibi works as before, and Settings says what isn't set up yet.

**Reminders.** The server sends them to each browser itself, and Upstash QStash (free) wakes it up at the right minute.

1. Run `pnpm push:keys --vercel` once. It makes `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` and sends them to Vercel.
2. Make a free account at https://console.upstash.com and open QStash. Its Quickstart shows `QSTASH_TOKEN`,
   `QSTASH_CURRENT_SIGNING_KEY` and `QSTASH_NEXT_SIGNING_KEY`. Add all three in Vercel, under Settings, Environment
   Variables, for Production. An account in the American region also needs `QSTASH_URL=https://qstash-us-east-1.upstash.io`.
3. Redeploy: in Vercel, open the newest deployment and pick Redeploy.
4. On every device, open Settings, Reminders, and turn on "Reminders on this device". On an iPhone, put Hibi on the Home
   Screen first and open it from there.

**Google Calendar.** Read only.

1. On a computer, open the settings of Google Calendar and pick your calendar on the left.
2. Under "Integrate calendar", copy the "Secret address in iCal format". Treat it like a password.
3. In Hibi, open Settings, Connected, Google Calendar, and paste it. It is stored encrypted and never shown again.

**What sends to Hibi.** The job tracker, Michi and Claude each get a key of their own. Turn one on in Settings, Connected:
it shows the key once, and what to do with it. On a Mac the key goes into the Keychain. Then:

```bash
node scripts/hibi-send.mjs tracker update.json
```

**From a Google sheet.** A job tracker in a Google sheet can send by itself, every 6 hours. Do this on a computer:

1. In Hibi, open Settings, Connected, Job tracker, and tap "Copy the script".
2. In the sheet, open Extensions, Apps Script. Delete what is there, paste the script and save it.
3. In Hibi, copy the key. It works from that moment. Leave this page open.
4. Reload the sheet. After a few seconds there is a new menu Hibi: pick Connect.
5. Google asks for permission once, and says "Google hasn’t verified this app", because the script is your own. Click
   Advanced, then "Go to …". Only do this for a script you pasted yourself. If no box for the key opens after that, pick
   Connect again.
6. Paste the key. The sheet says what it sent. Then tap Done in Hibi.

The tab has to be called Applications, and its first row needs Company, Status, Applied, Next step and Follow-up on, in any
order. Nothing else is read, and interviews are not sent, as the sheet has no time for them. Dates are read in the time
zone of the sheet (File, Settings), so check that it is yours. The sheet can stay private (Share: Restricted). Whoever may
edit it could also get at the key. "Send now" and "Stop sending" are in the same menu. When something is wrong, Google
sends an email that says what. The script is [public/hibi-sheet.txt](public/hibi-sheet.txt).

The top of [scripts/hibi-send.mjs](scripts/hibi-send.mjs) says what each one may send. With a key an app can
send its own things; nothing in the planner can be read with it.

## Checks

- `pnpm check`: types, lint, tests and a build.
- In the browser, on made-up data in its own database:
  1. `node e2e/setup.mjs`
  2. `DATABASE_URL=postgres://hibi:hibi@localhost:54330/hibi_e2e pnpm exec next start -H localhost -p 3011` (after a build)
  3. `node e2e/pages.mjs laptop`, or `phone`. The same for `settings`, `sleep`, `walk`, `last-time`, `money`, `board`,
     `year`, `postcards`, `work`, `bills` and `connect`, each after step 1 again.

  They also run in any other look: `node e2e/pages.mjs laptop fort.top.round`, or `fort.top.round.night` for one light.

## Where things are

| What | Where |
|---|---|
| Rules: streaks, repeats, what is on a day, closing it | `src/lib/planner/rules.ts` |
| Every change there is, and what it does | `src/lib/planner/changes.ts` |
| Saving, also when offline | `src/lib/store.ts` → `src/app/api/changes` |
| Pages and the add form | `src/components` |
| Sums and dates of the pages under More | the other files in `src/lib/planner` |
| Photos of the vision board | `src/components/board-photos.ts` → `src/app/api/photos`, kept in the database |
| Styles, one file per area | `src/styles`, in the order of `src/app/globals.css` |
| The pictures | `src/scene` (`pnpm scene` after changing colours) |
| Where a picture's important part may be | `src/scene/covers`, one file per layout |
| Which pictures, lights, layouts and letters there are, and the switch for each layout | `src/lib/look.ts` |
| The fonts and their licences | `public/fonts`, made by `scripts/fonts.py` |
| The design pages and their sources | `design` |
| Tables | `src/db/schema.ts`, then `pnpm db:generate` |
