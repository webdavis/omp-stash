import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { pickerSheetOf } from "../../../src/picker/picker-sheet.ts";
import type { PickerHint, PickerSnapshot } from "../../../src/picker/picker.ts";

test("the title names the stash and the scope", () => {
  const sheet = sheetOf({ scope: "project" });

  expect(sheet.title).toBe("stash · project");
});

test("each draft is an item named by its first line, with its age, place and branch as its detail", () => {
  const sheet = sheetOf({
    rows: [
      { text: "one\nmore", age: "1m", place: "a", selected: false, hits: [] },
      { text: "two", age: "2m", place: "b", branch: "main", selected: true, hits: [] },
    ],
  });

  expect(sheet.items).toEqual([
    { id: "0", label: "one", detail: "1m · a" },
    { id: "1", label: "two", detail: "2m · b · main" },
  ]);
});

test("the selected draft's item is the selected one", () => {
  const sheet = sheetOf({
    rows: [
      { text: "one\nmore", age: "1m", place: "a", selected: false, hits: [] },
      { text: "two", age: "2m", place: "b", selected: true, hits: [] },
    ],
  });

  expect(sheet.selected).toBe("1");
});

test("an empty picker says why it is empty", () => {
  const sheet = sheetOf({ empty: "no match" });

  expect(sheet.empty).toBe("no match");
});

test("the search row is the one row above the drafts", () => {
  const sheet = sheetOf({ query: "todo", cursor: 4 });

  expect(sheet.term.head).toEqual([[{ t: "> ", s: "accent" }, { t: "todo" }, { t: " ", s: "inverse" }]]);
});

test("each item is drawn as its draft row", () => {
  const sheet = sheetOf({ rows: [{ text: "fix", age: "2h", place: "proj", selected: false, hits: [] }] });

  expect(sheet.term.rows).toEqual({
    "0": [{ t: "fix" }, { t: "  2h", s: "warning" }, { t: "  proj", s: "accent" }],
  });
});

test("the key table shows under the drafts after a blank row, in place of omp's own hints", () => {
  const sheet = sheetOf({}, [{ key: "enter", does: "insert" }]);

  expect(sheet.term).toMatchObject({
    hint: null,
    notes: [
      "",
      [
        { t: "enter  ", s: "warning" },
        { t: "insert", s: "muted" },
      ],
    ],
  });
});

test("a shorter terminal shows fewer drafts at a time", () => {
  const sheet = sheetOf({}, [{ key: "enter", does: "insert" }], 18);

  expect(sheet.term.maxRows).toBe(7);
});

test("a terminal too short for the keys shows no key table", () => {
  const sheet = sheetOf({}, [{ key: "enter", does: "insert" }], 12);

  expect(sheet.term.notes).toEqual([]);
});

test("a list of drafts that scrolls leaves a cell for the scrollbar", () => {
  const rows = Array.from({ length: 11 }, () => ({
    text: "a".repeat(80),
    age: "2h",
    place: "p",
    selected: false,
    hits: [],
  }));

  const sheet = sheetOf({ rows });

  expect(sheet.term.rows["0"][0]).toEqual({ t: `${"a".repeat(65)}…` });
});

test("the sheet carries the filter, its cursor and a placeholder for a host that draws its own search field", () => {
  const sheet = sheetOf({ query: "todo", cursor: 2 });

  expect(sheet).toMatchObject({ query: "todo", cursor: 2, placeholder: "type to filter", term: { search: false } });
});

function sheetOf(snapshot: Partial<PickerSnapshot> = {}, hints: PickerHint[] = [], rows = 24) {
  return pickerSheetOf(
    { scope: "path", scopes: [], total: 0, help: false, query: "", cursor: 0, rows: [], ...snapshot },
    hints,
    { columns: 80, rows },
    new MeasuredTextCutter(Bun.stringWidth),
  );
}
