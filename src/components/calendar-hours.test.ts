import { describe, expect, it } from "vitest";

import { thingsOn } from "@/lib/planner/rules";
import { event, planner, TODAY, todo } from "@/lib/planner/testing";

import { boxesOf, HOUR, hoursOf, lanesOf, PAIR } from "./calendar-hours";

/** Events of one day, each with its name, when it begins and how long it is. */
const day = (...xs: [id: string, min: number, len?: number][]) => lanesOf(thingsOn(planner({ events: xs.map(([id, min, len = 60]) => event({ id, title: id, date: TODAY, min, len })) }), TODAY, TODAY));
const lanes = (slots: ReturnType<typeof day>) => slots.map((s) => `${s.x.id} ${s.lane + 1}/${s.lanes}`);
/** Name, top, bottom and lines, as a week or a day draws them from 6 am on. */
const draw = (slots: ReturnType<typeof day>, stacked = true) => boxesOf(slots, hoursOf([slots], 6).y, stacked).map((b) => [b.x.id, b.top, b.top + b.height, b.lines]);

describe("things at the same time", () => {
  it("get a lane each, and use one again once it is free", () => {
    expect(lanes(day(["a", 600], ["b", 600], ["c", 660]))).toEqual(["a 1/2", "b 2/2", "c 1/1"]);
    expect(lanes(day(["long", 600, 180], ["b", 600], ["c", 660]))).toEqual(["long 1/2", "b 2/2", "c 2/2"]);
    expect(lanes(day(["a", 600, 15], ["b", 615, 15]))).toEqual(["a 1/2", "b 2/2"]);
  });
  it("aren't 9 pm and 1 am, though both are on the same day of the planner", () => {
    expect(lanes(day(["nine", 1260], ["one", 60]))).toEqual(["one 1/1", "nine 1/1"]);
    expect(lanes(day(["nine", 1260], ["ten", 1290], ["one", 60], ["half past", 90, 30]))).toEqual(["one 1/2", "half past 2/2", "nine 1/2", "ten 2/2"]);
  });
});

describe("the hours", () => {
  it("are as high as the names that begin in them, where things share a time", () => {
    const high = (...columns: ReturnType<typeof day>[]) => { const { tops } = hoursOf(columns, 6); return tops.slice(1).map((t, i) => t - tops[i]).slice(0, 4); };
    expect(high(day(["a", 420, 30], ["b", 450, 30]))).toEqual([HOUR, HOUR, HOUR, HOUR]);
    expect(high(day(["a", 420], ["b", 420]), day(["c", 480], ["d", 480], ["e", 500]))).toEqual([HOUR, 2 * PAIR, 3 * PAIR, HOUR]);
  });
  it("turn a place back into its half hour", () => {
    const { y, at, tops } = hoursOf([day(["a", 420], ["b", 420], ["c", 440])], 6);
    for (let min = 360; min < 1440; min += 30) expect([at(y(min)), at(y(min) + 20)]).toEqual([min, min]);
    expect([at(-1), at(y(1440) + 1), y(1440)]).toEqual([360, 1410, tops.at(-1)]);
  });
});

describe("a column of a week", () => {
  it("keeps two lines of every name free", () => {
    expect(draw(day(["a", 420], ["b", 420]))).toEqual([["a", 54, 141, 2], ["b", 99, 141, 2]]);
    for (const [, , , lines] of draw(day(["a", 420], ["b", 420], ["c", 420, 30], ["d", 435], ["e", 465, 15]))) expect(lines).toBeGreaterThanOrEqual(2);
  });
  it("leaves what is alone at its time as it is", () => expect(draw(day(["a", 420, 30], ["b", 450, 30], ["c", 480, 120]))).toEqual([["a", 54, 78, 1], ["b", 81, 105, 1], ["c", 108, 213, 5]]));
  it("puts a short one on a long one, and ends both on time", () => expect(draw(day(["long", 420, 180], ["b", 480, 60]))).toEqual([["long", 54, 213, 2], ["b", 108, 159, 2]]));
  it("never lets one that had to move down cover the next", () => {
    const boxes = draw(day(["a", 420, 30], ["b", 420, 30], ["c", 420, 30], ["d", 450, 30]));
    expect(boxes.map(([, top]) => top)).toEqual([54, 99, 144, 189]);
  });
  it("draws to-dos too, which have no length", () => {
    const slots = lanesOf(thingsOn(planner({ todos: [todo({ id: "a", date: TODAY, min: 540 }), todo({ id: "b", date: TODAY, min: 540 })] }), TODAY, TODAY));
    expect(draw(slots)).toEqual([["a", 162, 204, 2], ["b", 207, 249, 2]]);
  });
});

it("a single day has room for lanes, so there everything stays at its time", () => expect(draw(day(["a", 420], ["b", 420, 30]), false)).toEqual([["a", 54, 141, 4], ["b", 54, 96, 2]]));
