import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { searchRowOf } from "../../../src/picker/search-row.ts";

test("the search row shows the filter after a prompt mark, with a caret cell after it", () => {
  const row = rowOf("todo", 4);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: "todo", s: "text" },
    { t: " ", s: "fill bg:caret" },
  ]);
});

test("a cursor inside the filter puts the caret on the whole character at it", () => {
  const row = rowOf("a👍🏽b", 1);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: "a", s: "text" },
    { t: "👍🏽", s: "fill bg:caret" },
    { t: "b", s: "text" },
  ]);
});

test("an empty search row says to type after the caret", () => {
  const row = rowOf("", 0);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: " ", s: "fill bg:caret" },
    { t: " type to filter", s: "muted" },
  ]);
});

test("a filter wider than its row shows its end before the caret", () => {
  const row = rowOf("abcdefghij", 10, 8);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: "…ghij", s: "text" },
    { t: " ", s: "fill bg:caret" },
  ]);
});

test("the text after the caret is cut to the room left in the row", () => {
  const row = rowOf("abcdefghij", 2, 8);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: "ab", s: "text" },
    { t: "c", s: "fill bg:caret" },
    { t: "de…", s: "text" },
  ]);
});

test("a row with no room after the caret shows nothing after it", () => {
  const row = rowOf("abcdefghij", 5, 8);

  expect(row).toEqual([
    { t: "> ", s: "accent" },
    { t: "abcde", s: "text" },
    { t: "f", s: "fill bg:caret" },
  ]);
});

function rowOf(query: string, cursor: number, width = 40) {
  return searchRowOf(query, cursor, width, new MeasuredTextCutter(Bun.stringWidth));
}
