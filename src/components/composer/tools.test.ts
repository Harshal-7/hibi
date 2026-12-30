import { expect, it } from "vitest";

import { event, habit, planner, TODAY, todo } from "@/lib/planner/testing";
import type { Change } from "@/lib/planner/types";

import { changesOf, draftOf, type FormKind, type Prefill } from "../composer-draft";
import { isOff, usualTimes, wentTo } from "./tools";

const draft = (kind: FormKind, pre: Prefill) => draftOf(kind, TODAY, null, { title: "Thing", ...pre });
const add = (kind: FormKind, pre: Prefill, date = TODAY) => {
  const d = draft(kind, pre), p = planner();
  return wentTo(d, changesOf(d, p, TODAY, null, "new") as Change[], { p, date, today: TODAY }, "new");
};
it("says where a new thing went, when that isn't the day on the screen", () => {
  expect(add("todo", {})).toBe("Added");
  expect(add("todo", { date: "2027-01-21" }, "2027-01-21")).toBe("Added");
  expect(add("todo", { date: "2027-01-21", min: 960 })).toBe("Saved for tomorrow, 4 pm");
  expect(add("todo", {}, "2027-01-21")).toBe("Saved for today");
  expect(add("todo", { when: "inbox" })).toBe("In your inbox");
  expect(add("todo", { when: "someday" })).toBe("Saved for someday");
  expect(add("event", { date: "2027-02-12", min: 690 })).toBe("Saved for Fri, 12 Feb, 11:30 am");
  expect(add("event", { repeat: "week", weekdays: [0, 4], min: 1080 })).toBe("Saved for every Mon, Fri, 6 pm");
  expect(add("event", { repeat: "week", weekdays: [2], min: 1080 })).toBe("Added");
  expect(add("event", { date: "2027-03-14", birthday: true })).toBe("Saved for 14 March");
  expect(add("habit", {}, "2027-01-21")).toBe("Added");
  expect(add("goal", { by: "2027-06-30" })).toBe("Added");
});
it("switches off what a thing can't have", () => {
  const off = (kind: FormKind, pre: Prefill) => (["day", "time", "repeat", "goal", "main"] as const).filter((x) => isOff(draft(kind, pre), x));
  expect(off("todo", {})).toEqual([]);
  expect(off("todo", { when: "inbox" })).toEqual(["time", "repeat", "main"]);
  expect(off("event", { birthday: true })).toEqual(["time", "repeat", "goal", "main"]);
});
it("offers the times someone uses most, then common ones", () => {
  expect(usualTimes(planner())).toEqual([540, 780, 960, 1140]);
  expect(usualTimes(planner({ habits: [habit({ min: 390 }), habit({ min: 1320 })], todos: [todo({ min: 390 }), todo({ min: 700 })], events: [event({ min: 1320 })] }))).toEqual([390, 540, 960, 1320]);
});
