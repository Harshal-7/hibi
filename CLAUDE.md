@AGENTS.md

# Hibi 日々

A private planner for one person. One Next.js app, Postgres through Drizzle, a passphrase sign-in. See README.md.

**Before any work:** pull the newest `main`, then read `HANDOFF.md` and `TASKS.md`. More than one Claude account works on
this repo, so those two files are how one tells the other what happened. Update them in the same pull request as the work.

- **Dates**: all day maths goes through `src/lib/day.ts` (India time, a day starts at 4 am, weeks start on Monday).
- **Changes**: the browser holds the whole planner. Every action is a `Change`, applied at once with `applyChange` and
  then sent to the server. Sending one twice must do no harm. A new action is a new kind of `Change`, with a test.
- **Look**: picture, layout and letters are read only from `src/lib/look.ts`, so a settings page can swap them later.
- **Privacy**: this repo is public. Real planner data lives only in the database. Never commit `.env*`, `data/starter.json` or a backup file.
  Nothing personal in docs, samples, commit messages or screenshots either: use made-up names and days.
- **Workflow**: never push to `main`. Prefixed branches (`feature/…`, `fix/…`, `chore/…`), a pull request, a merge commit.
  `pnpm check` passes first. Merge only when the owner says "merge".
