import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { skin } from "./money-land";

it.each(["morning", "day", "evening", "night"] as const)("the page goes on in the colour of the deep water: %s", (light) => {
  const css = readFileSync("src/styles/money.css", "utf8"), own = css.match(new RegExp(`\\[data-time=${light}\\]\\{--m-deep:(#\\w+)\\}`)) ?? css.match(/^\[data-page=Money\]\{--m-deep:(#\w+)\}/m);
  expect(own?.[1]).toBe((skin(light) as Record<string, string>)["--deep"]);
});
