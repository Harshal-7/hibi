import { createDb } from "@/db/client";
import { loadPlanner, noteCopy, saveChanges } from "@/db/planner";
import { addDays, dayOf, weekday } from "@/lib/day";
import { due } from "@/lib/planner/rules";
import { event, goal, habit, todo } from "@/lib/planner/testing";
import type { Change, Planner } from "@/lib/planner/types";

import { LINES, more, work, year, YEAR } from "./fill-more.mjs";

const url = process.env.DATABASE_URL ?? "", demo = url.endsWith("/hibi_demo");
if (!demo && !url.endsWith("/hibi_e2e")) throw new Error("This only fills the demo and the test database.");
const today = dayOf(Date.now()), d = (n: number) => addDays(today, n), db = createDb(url);

const habits = [
  habit({ id: "code", name: "Coding practice", tile: "blue", icon: "code-xml", type: "mins", target: 60, min: 1080, goalId: "job", startOn: d(-40), sort: 0 }),
  habit({ id: "kanji", name: "Kanji", tile: "red", icon: "あ", type: "count", target: 10, unit: "cards", goalId: "n4", startOn: d(-40), sort: 1 }),
  habit({ id: "walk", name: "Walk", tile: "teal", icon: "footprints", pattern: "times", times: 3, startOn: d(-40), sort: 2 }),
  habit({ id: "read", name: "Read before bed", tile: "violet", icon: "book-open", type: "yes", target: 1, min: 1320, startOn: d(-40), sort: 3 }),
];
const changes: Change[] = [
  { do: "profile", name: "Asha", word: { year: "2027", word: "Steady" } },
  { do: "goal", row: goal({ id: "job", name: "A job in Tokyo", by: d(120), note: "", priv: true, sort: 0, steps: [{ t: "Update the resume", k: true }, { t: "Apply to ten places", k: false }, { t: "First interview", k: false }] }) },
  { do: "goal", row: goal({ id: "n4", name: "Japanese N4", by: d(186), note: "exam day", tile: "red", icon: "あ", sort: 1, steps: [{ t: "Finish the kana", k: true }, { t: "300 kanji", k: true }, { t: "Book the exam", k: false }, { t: "Two mock tests", k: false }] }) },
  { do: "goal", row: goal({ id: "fund", name: "Six months of savings", by: null, tile: "teal", icon: "wallet", sort: 2, steps: [{ t: "Open the account", k: true }, { t: "First month in", k: false }] }) },
  ...habits.map((row): Change => ({ do: "habit", row })),
  { do: "event", row: event({ id: "class", title: "Japanese class", tile: "red", icon: "あ", date: d(-20), min: 660, len: 90, repeat: "week", days: [weekday(today), 5], goalId: "n4" }) },
  { do: "event", row: event({ id: "dinner", title: "Dinner with Meera", tile: "orange", icon: "coffee", date: today, min: 1200, len: 90 }) },
  { do: "event", row: event({ id: "bday", title: "Rohan’s birthday", tile: "pink", icon: "cake", date: d(7), repeat: "year", birthday: true, min: null }) },
  { do: "todo", row: todo({ id: "main", title: "Send the two applications", tile: "orange", icon: "send", date: today, main: true, min: 600, goalId: "job" }) },
  { do: "todo", row: todo({ id: "late", title: "Pay the electricity bill", tile: "teal", icon: "wallet", date: d(-1) }) },
  { do: "todo", row: todo({ id: "bank", title: "Call the bank", icon: "phone", date: today, min: 960 }) },
  { do: "todo", row: todo({ id: "plants", title: "Water the plants", tile: "teal", icon: "sun", date: d(2), repeat: "week", anchor: d(2) }) },
  { do: "todo", row: todo({ id: "cap", title: "Buy a warm cap", date: null, list: "inbox" }) },
  { do: "todo", row: todo({ id: "visa", title: "Read about the visa papers", date: null, list: "inbox", goalId: "job" }) },
  { do: "todo", row: todo({ id: "guitar", title: "Learn one song on the guitar", tile: "violet", icon: "music", date: null, list: "someday" }) },
];
await loadPlanner(db);
await db.$client.query("update profile set data = jsonb_set(data, '{startedOn}', to_jsonb($1::text))", [d(demo ? -YEAR : -30)]);
const p = { logs: {}, habits, seen: {} } as unknown as Planner;
for (let n = -30; n < 0; n++) {
  if (n !== -9) changes.push({ do: "day", date: d(n), closed: true, mood: (n + 40) % 5, line: LINES[-n] ?? "" });
  for (const h of habits) if (due(p, h, d(n)) && (n * 7 + h.sort * 5) % 11 && (h.id !== "walk" || n % 2)) changes.push({ do: "log", habitId: h.id, date: d(n), amount: h.target, done: true });
}
await saveChanges(db, [...changes, ...more(today), ...(demo ? year(today) : [])]);
await work(db, today);
// As if the weekly backup ran last Sunday.
await noteCopy(db, d(-weekday(today) - 1));
await db.$client.end();
console.log(`The made-up ${demo ? "" : "test "}planner is ready.`);
