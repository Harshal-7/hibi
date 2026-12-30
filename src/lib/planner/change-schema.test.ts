import { expect, it } from "vitest";

import { changeSchema } from "./change-schema";
import { habit, todo } from "./testing";

it("cleans what a paste can bring along", () => {
  expect(changeSchema.parse({ do: "todo", row: todo({ title: " Buy\u0000milk\u0007" }) })).toMatchObject({ row: { title: "Buy milk" } });
  expect(changeSchema.safeParse({ do: "habit", row: habit({ name: "\u0000" }) }).success).toBe(false);
});
