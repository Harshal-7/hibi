import { expect, it } from "vitest";

import { readLength, readTime } from "./parse";

it("reads typed times and lengths", () => {
  expect(["730", "7.30 pm", "19:30", "7", "12am", "12 pm"].map(readTime)).toEqual([450, 1170, 1170, 420, 0, 720]);
  expect(["25:00", "7:75", "13 pm", "soon", ""].map(readTime)).toEqual([null, null, null, null, null]);
  expect(["1h 15", "1.5 hours", "45 min", "45", "2 h"].map(readLength)).toEqual([75, 90, 45, 45, 120]);
  expect(["", "3", "20 h", "long"].map(readLength)).toEqual([null, null, null, null]);
});
