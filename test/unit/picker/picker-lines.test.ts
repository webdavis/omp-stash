import { expect, test } from "bun:test";
import { pickerLinesOf } from "../../../src/picker/picker-lines.ts";

test("the filter line shows the scope and the query", () => {
  const lines = pickerLinesOf({ scope: "project", query: "todo", cursor: 0, rows: [] });

  expect(lines[0]).toBe("omp-stash · project · todo");
});

test("a selected row is marked and shows its text, age and context", () => {
  const lines = pickerLinesOf({
    scope: "path",
    query: "",
    cursor: 0,
    rows: [{ text: "first line", age: "2h", context: "proj", selected: true }],
  });

  expect(lines[1]).toBe("› first line · 2h · proj");
});

test("a row that is not selected has a blank marker", () => {
  const lines = pickerLinesOf({
    scope: "path",
    query: "",
    cursor: 0,
    rows: [{ text: "other", age: "1d", context: "x", selected: false }],
  });

  expect(lines[1]).toBe("  other · 1d · x");
});

test("a row shows only the first line of its text", () => {
  const lines = pickerLinesOf({
    scope: "path",
    query: "",
    cursor: 0,
    rows: [{ text: "first\nsecond", age: "1d", context: "x", selected: false }],
  });

  expect(lines[1]).toBe("  first · 1d · x");
});

test("an empty picker shows why it is empty", () => {
  const lines = pickerLinesOf({ scope: "path", query: "", cursor: 0, rows: [], empty: "nothing stashed" });

  expect(lines).toEqual(["omp-stash · path · ", "nothing stashed"]);
});
