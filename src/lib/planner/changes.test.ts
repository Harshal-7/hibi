import { expect, it } from "vitest";

import { reordered } from "./changes";

const rows = (...sorts: number[]) => sorts.map((sort, i) => ({ id: "abcd"[i], sort }));
const after = (all: ReturnType<typeof rows>, id: string, to: number) => { const moved = reordered(all, id, to); return all.map((x) => moved.find((m) => m.id === x.id) ?? x).sort((a, b) => a.sort - b.sort).map((x) => x.id).join(""); };

it("puts one in another place, and touches only the ones in between", () => {
  const all = rows(2, 5, 9, 30);
  expect([after(all, "a", 2), after(all, "d", 0), after(all, "b", 1)]).toEqual(["bcad", "dabc", "abcd"]);
  expect(reordered(all, "b", 2)).toEqual([{ id: "c", sort: 5 }, { id: "b", sort: 9 }]);
  expect(reordered(all, "gone", 1)).toEqual([]);
});
it("also when some had the same number", () => expect(after(rows(3, 3, 3), "c", 0)).toBe("cab"));
