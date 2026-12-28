import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { sideBySideOf } from "../../../src/picker/side-by-side.ts";
import type { Span } from "../../../src/picker/span.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);
const TABS: Span[] = [{ t: "tabs" }];

function texts(rows: Span[][]): string[] {
  return rows.map((row) => row.map((span) => span.t).join(""));
}

test("the list, blank rows and the tabs stand beside the preview, after a line", () => {
  const rows = sideBySideOf([[{ t: "one" }], [{ t: "two" }]], TABS, [[{ t: "p1" }]], 6, 4, 4, "unicode", CUTTER);

  expect(texts(rows)).toEqual(["one    │ p1  ", "two    │     ", "       │     ", "tabs   │     "]);
});

test("the list shows no more rows than leave room for the tabs", () => {
  const list = [[{ t: "one" }], [{ t: "two" }], [{ t: "six" }]];

  const rows = sideBySideOf(list, TABS, [], 6, 4, 3, "unicode", CUTTER);

  expect(texts(rows)).toEqual(["one    │     ", "two    │     ", "tabs   │     "]);
});

test("a row wider than its column is cut to the column", () => {
  const rows = sideBySideOf([[{ t: "a long one" }]], TABS, [[{ t: "a long one" }]], 6, 4, 2, "unicode", CUTTER);

  expect(texts(rows)[0]).toBe("a lon… │ a l…");
});

test("the line between the columns is in the line colour", () => {
  const [row] = sideBySideOf([], TABS, [], 6, 4, 1, "unicode", CUTTER);

  expect(row).toContainEqual({ t: " │ ", s: "line" });
});

test("the ascii icon set draws the line between the columns as a bar", () => {
  const rows = sideBySideOf([], TABS, [], 6, 4, 1, "ascii", CUTTER);

  expect(texts(rows)).toEqual(["tabs   |     "]);
});
