import { expect, test } from "bun:test";
import { countRowOf } from "../../../src/picker/count-row.ts";

test("the count row shows the drafts listed out of the drafts in the scope", () => {
  expect(countRowOf(5, 6)).toEqual([{ t: "  " }, { t: "5/6", s: "count" }]);
});

test("with marked drafts the count row adds how many are marked", () => {
  expect(countRowOf(5, 6, 2)).toEqual([{ t: "  " }, { t: "5/6 (2)", s: "count" }]);
});
