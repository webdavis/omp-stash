import { expect, test } from "bun:test";
import { searchRowOf } from "../../../src/picker/search-row.ts";

test("the search row shows the filter after a prompt mark, with a caret cell after it", () => {
  const row = rowOf("todo", 4);

  expect(row).toEqual([{ t: "> ", s: "accent" }, { t: "todo" }, { t: " ", s: "inverse" }]);
});

test("a cursor inside the filter puts the caret on the whole character at it", () => {
  const row = rowOf("a👍🏽b", 1);

  expect(row).toEqual([{ t: "> ", s: "accent" }, { t: "a" }, { t: "👍🏽", s: "inverse" }, { t: "b" }]);
});

test("an empty search row says to type after the caret", () => {
  const row = rowOf("", 0);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: " ", s: "inverse" },
    { t: " type to filter", s: "muted" },
  ]);
});

function rowOf(query: string, cursor: number) {
  return searchRowOf(query, cursor);
}
