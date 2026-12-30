import { addDays, type Day } from "@/lib/day";
import { saveChanges } from "@/db/planner";
import type { Db } from "@/db/client";
import { invites, links } from "@/db/schema";
import { bill, flow, follow, interview, payment, pin, rare, target, win } from "@/lib/planner/testing";
import type { Change, Flow, Rare } from "@/lib/planner/types";

/** Made-up nights, money and the rest of what the pages under More show. The same every time. */
export function more(today: Day): Change[] {
  const d = (n: number) => addDays(today, n), changes: Change[] = [];

  // Five weeks of nights. One was not written down, and last night still waits.
  const late = [-20, 10, -35, 5, 40, 75, 60], slept = [430, 415, 455, 440, 380, 405, 500];
  for (let n = -34; n < 0; n++) {
    const k = (n + 70) % 7, bed = late[k] + ((n * 13) % 31);
    if (n !== -12) changes.push({ do: "night", date: d(n), bed, up: bed + slept[k] + ((n * 17) % 41) });
  }

  // Things done once in a while: some just done, some long ago.
  const rares: [Partial<Rare>, number[]][] = [
    [{ id: "sheets", name: "Change the sheets", tile: "violet", icon: "bed" }, [12, 25, 40, 54]],
    [{ id: "hair", name: "Haircut", tile: "pink", icon: "scissors" }, [36, 70, 103]],
    [{ id: "dentist", name: "Dentist", tile: "blue", icon: "smile", every: 180 }, [241]],
    [{ id: "filter", name: "Water filter", tile: "teal", icon: "droplets", every: 90 }, [124, 215]],
    [{ id: "backup", name: "Back up the laptop", tile: "red", icon: "hard-drive" }, [21, 50, 82]],
    [{ id: "bike", name: "Bike service", tile: "orange", icon: "bike", every: 180 }, [168]],
    [{ id: "leela", name: "Call Aunt Leela", tile: "slate", icon: "phone" }, [9, 24, 37]],
    [{ id: "plant", name: "Water the big plant", tile: "teal", icon: "sprout", every: 7 }, [8, 15, 22, 29]],
  ];
  for (const [i, [row, ago]] of rares.entries()) changes.push({ do: "rare", row: rare({ ...row, sort: i }) }, ...ago.map((n): Change => ({ do: "did", rareId: row.id!, date: d(-n), on: true })));

  // Money: a salary, two fixed costs, and what goes out by the day. Last month and this one.
  const from = d(-62).slice(0, 7), flows: Partial<Flow>[] = [
    { id: "salary", name: "Salary", way: "in", tile: "teal", icon: "banknote", monthly: [{ from, amount: 60_000 }] },
    { id: "extra", name: "Extra", way: "in", tile: "blue", icon: "gift" },
    { id: "rent", name: "Rent", tile: "violet", icon: "house", monthly: [{ from, amount: 18_000 }] },
    { id: "internet", name: "Internet", tile: "slate", icon: "wifi", monthly: [{ from, amount: 900 }] },
    { id: "food", name: "Food", tile: "orange", icon: "shopping-basket" },
    { id: "travel", name: "Travel", tile: "blue", icon: "bus" },
    { id: "fun", name: "Fun", tile: "pink", icon: "clapperboard" },
  ];
  changes.push(...flows.map((row, sort): Change => ({ do: "flow", row: flow({ ...row, sort }) })));
  const pay = (flowId: string, ago: number, amount: number, note = "") => changes.push({ do: "payment", row: payment({ id: `${flowId}${ago}`, flowId, date: d(-ago), amount, note }) });
  for (let n = 0; n < 60; n += 2) pay("food", n, 180 + ((n * 37) % 11) * 65, n % 6 ? "" : "Vegetables");
  for (let n = 1; n < 60; n += 5) pay("travel", n, 120 + ((n * 7) % 5) * 90, n % 3 ? "" : "Train");
  for (const [n, amount, note] of [[3, 640, "Cinema"], [11, 1450, "Dinner out"], [19, 899, "A game"], [33, 1200, "Museum and lunch"], [47, 700, ""]] as const) pay("fun", n, amount, note);
  pay("extra", 6, 3000, "Sold the old phone");

  // The board
  changes.push(
    { do: "pin", row: pin({ id: "p-tokyo", kind: "drawing", picture: "tokyo", text: "", tile: "blue", goalId: "job", x: 40, y: 50, size: 380, turn: -3, sort: 0 }) },
    { do: "pin", row: pin({ id: "p-steady", text: "Steady", tile: "orange", x: 460, y: 70, size: 220, turn: 3, sort: 1 }) },
    { do: "pin", row: pin({ id: "p-house", kind: "drawing", picture: "house", text: "", tile: "teal", goalId: "fund", x: 710, y: 40, size: 250, turn: 2, sort: 2 }) },
    { do: "pin", row: pin({ id: "p-kanji", text: "夢", tile: "slate", goalId: "n4", x: 420, y: 330, size: 200, turn: -4, sort: 3 }) },
    { do: "pin", row: pin({ id: "p-shoes", kind: "drawing", picture: "shoes", text: "", tile: "pink", x: 90, y: 400, size: 270, turn: 4, sort: 4 }) },
    { do: "pin", row: pin({ id: "p-guitar", kind: "drawing", picture: "guitar", text: "", tile: "violet", x: 660, y: 350, size: 300, turn: 3, sort: 5 }) },
  );
  return changes;
}

/** Lines written when a day was closed, by how many days ago. */
export const LINES: Record<number, string> = {
  1: "Rain all day. Read half the book.", 3: "Lunch on the roof with everyone.", 6: "The interview went well, I think.", 8: "Slow day. That’s fine too.", 13: "Finally fixed the bike light.", 17: "Called home for an hour.",
  21: "First full page without looking anything up.", 26: "Too much coffee, too many tabs.", 30: "First cold morning. Walked the long way home. It was worth it.",
};

/** How many days ago the demo began. */
export const YEAR = 362;
const SAID = ["A slow morning, and that was fine.", "Finished what I had put off all week.", "Too tired. Early to bed.", "Laughed until it hurt.", "Long walk by the river."];
/** A year of closed days, with moods that come and go. The days right before the last month stay open, so the streak doesn't go back a year. */
export function year(today: Day): Change[] {
  const changes: Change[] = [];
  for (let n = YEAR; n > 34; n--) {
    const wave = Math.sin(n / 26) + Math.sin(n / 7) * 0.6, mood = Math.min(4, Math.max(0, Math.round(2.4 + wave * 1.1 + ((n * 13) % 5) / 5)));
    if ((n * 7) % 23) changes.push({ do: "day", date: addDays(today, -n), closed: true, mood, line: n % 9 ? "" : SAID[n % 5] });
  }
  return changes;
}

/** What round 2 brought: work, bills, savings, and links that already brought something. Every name here is made up. */
export async function work(db: Db, today: Day) {
  const d = (n: number) => addDays(today, n), at = new Date(Date.now() - 25 * 6e4);
  await saveChanges(db, [
    { do: "interview", row: interview({ id: "kumo", who: "Kumo Studio", round: "Round 2, with the design team", date: today, min: 1080, sheet: "https://example.com/kumo", list: [{ t: "Look at their last three projects", k: true }, { t: "Two stories about hard bugs", k: true }, { t: "Three questions for them", k: true }, { t: "Test the camera and the sound", k: false }, { t: "Water and a pen", k: false }] }) },
    { do: "interview", row: interview({ id: "north", who: "Northwind", round: "First call", tile: "blue", date: d(1), min: 660, len: 30, list: [{ t: "Read what they do", k: true }, { t: "One minute about me", k: false }, { t: "What I want to ask", k: false }] }) },
    { do: "interview", row: interview({ id: "lantern", who: "Blue Lantern", round: "Last round, a small talk", tile: "violet", date: d(6), min: 900, len: 60 }) },
    { do: "follow", row: follow({ id: "crane", who: "Paper Crane Labs", why: "Sent 9 days ago, no answer yet", on: d(-1) }) },
    { do: "follow", row: follow({ id: "osprey", who: "Osprey Lane", why: "They wanted to write on Monday", on: today }) },
    { do: "follow", row: follow({ id: "kettle", who: "Tin Kettle", why: "Say thanks for yesterday’s call", on: today }) },
    { do: "follow", row: follow({ id: "fern", who: "Fern and Field", why: "Sent 6 days ago, no answer yet", on: d(2) }) },
    ...([["w1", "Fixed the slow search. It is four times faster now.", 1], ["w2", "Showed the new team around for a day", 5], ["w3", "My talk about small pictures went well", 9], ["w4", "Shipped the new sign-up page", 31], ["w5", "A customer wrote to say thank you", 38]] as const).map(([id, text, ago]): Change => ({ do: "win", row: win({ id, text, date: d(-ago) }) })),
    { do: "bill", row: bill({ id: "power", name: "Electricity", tile: "orange", icon: "zap", amount: 1840, next: today }) },
    { do: "bill", row: bill({ id: "phone", name: "Phone", tile: "blue", icon: "phone", amount: 399, next: d(4), auto: true }) },
    { do: "bill", row: bill({ id: "domain", name: "Website", tile: "violet", icon: "globe", amount: 1099, next: d(7), every: "year" }) },
    { do: "bill", row: bill({ id: "music", name: "Music", tile: "pink", icon: "music", amount: 119, next: d(19), auto: true }) },
    { do: "bill", row: bill({ id: "health", name: "Health insurance", tile: "red", icon: "heart", amount: 11_400, next: d(82), every: "year" }) },
    { do: "target", row: target({ id: "laptop", name: "A new laptop", tile: "slate", icon: "code-xml", has: 48_000, needs: 80_000, by: d(170) }) },
    { do: "target", row: target({ id: "sea", name: "A week by the sea", tile: "teal", icon: "plane", has: 6000, needs: 25_000 }) },
    { do: "money", savings: 290_000 },
    { do: "limit", flowId: "food", amount: 9000 }, { do: "limit", flowId: "travel", amount: 2500 }, { do: "limit", flowId: "fun", amount: 2000 },
  ]);
  await db.insert(links).values([{ name: "google", on: true, at }, { name: "tracker", on: true, at, numbers: { sent: 42, replied: 9 } }]);
  await db.insert(invites).values([
    { id: "g1", title: "Design review", date: today, min: 900, len: 30, place: "Video call" }, { id: "g2", title: "Coffee with Ravi", date: d(1), min: 1020, len: 60, place: "Corner House" }, { id: "g3", title: "Team lunch", date: d(2), min: 780, len: 60, place: "" },
    { id: "g4", title: "A long weekend", date: d(6), min: null, len: 1440, place: "" }, { id: "g5", title: "Design review", date: d(7), min: 900, len: 30, place: "Video call" }, { id: "g6", title: "Yoga with Meera", date: d(-4), min: 480, len: 60, place: "" },
  ]);
}
