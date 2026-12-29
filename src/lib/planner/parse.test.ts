import { describe, expect, it } from "vitest";

import { parseLine, readLength, readTime } from "./parse";

const at = (text: string, today = "2027-01-20") => { const p = parseLine(text, today); return [p.title, p.date, p.min]; };

describe("quick add", () => {
  it.each([
    ["call bank tomorrow 4pm", "Call bank", "2027-01-21", 960],
    ["gym 6:30pm", "Gym", null, 1110],
    ["buy milk today", "Buy milk", "2027-01-20", null],
    ["movie tonight", "Movie", "2027-01-20", 1200],
    ["dentist on friday at 11", "Dentist", "2027-01-22", 660],
    ["pay rent fri 6pm", "Pay rent", "2027-01-22", 1080],
    ["standup 09:15", "Standup", null, 555],
    ["send form 5 feb", "Send form", "2027-02-05", null],
    ["send form on 5th January", "Send form", "2028-01-05", null],
    ["tea at 4", "Tea", null, 960],
  ])("%s", (text, title, date, min) => expect(at(text)).toEqual([title, date, min]));
  it("means the next one when today is that weekday", () => expect(at("class wednesday")[1]).toBe("2027-01-27"));
  it("leaves words that only look like days or times", () => {
    expect(at("buy sun cream")).toEqual(["Buy sun cream", null, null]);
    expect(at("read 20 pages")).toEqual(["Read 20 pages", null, null]);
    expect(at("may the fourth party")).toEqual(["May the fourth party", null, null]);
    expect(at("version 30 feb")).toEqual(["Version 30 feb", null, null]);
    expect(at("bus 45pm")).toEqual(["Bus 45pm", null, null]);
  });
  it("gives no name when there is only a day", () => expect(at("tomorrow")[0]).toBe(""));
});

it("reads typed times and lengths", () => {
  expect(["730", "7.30 pm", "19:30", "7", "12am", "12 pm"].map(readTime)).toEqual([450, 1170, 1170, 420, 0, 720]);
  expect(["25:00", "7:75", "13 pm", "soon", ""].map(readTime)).toEqual([null, null, null, null, null]);
  expect(["1h 15", "1.5 hours", "45 min", "45", "2 h"].map(readLength)).toEqual([75, 90, 45, 45, 120]);
  expect(["", "3", "20 h", "long"].map(readLength)).toEqual([null, null, null, null]);
});
