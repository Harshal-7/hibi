import { addDays, type Day } from "@/lib/day";
import { flow, payment, pin, rare } from "@/lib/planner/testing";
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
