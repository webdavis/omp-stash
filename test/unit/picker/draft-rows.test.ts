import { expect, test } from "bun:test";
import { draftRowsOf } from "../../../src/picker/draft-rows.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerSnapshot } from "../../../src/picker/picker.ts";

test("a row shows the draft's first line, then its age, place and branch in their own colors", () => {
  const rows = rowsOf([
    { text: "fix the loop\nmore", age: "2h", place: "proj", branch: "main", selected: false, hits: [] },
  ]);

  expect(rows).toEqual([
    [{ t: "fix the loop" }, { t: "  2h", s: "warning" }, { t: "  proj", s: "accent" }, { t: "  main", s: "success" }],
  ]);
});

test("a detail that no row has is left out", () => {
  const rows = rowsOf([{ text: "fix", age: "2h", place: "~/a", selected: false, hits: [] }]);

  expect(rows).toEqual([[{ t: "fix" }, { t: "  2h", s: "warning" }, { t: "  ~/a", s: "accent" }]]);
});

test("the details line up under each other, right after the widest draft", () => {
  const rows = rowsOf([
    { text: "fix the retry loop in the uploader", age: "2h", place: "proj", branch: "main", selected: false, hits: [] },
    { text: "write docs", age: "13d", place: "omp-stash", branch: "feat/ui", selected: false, hits: [] },
  ]);

  expect(rows).toEqual([
    [
      { t: "fix the retry loop in the uploader" },
      { t: "  2h ", s: "warning" },
      { t: "  proj     ", s: "accent" },
      { t: "  main   ", s: "success" },
    ],
    [
      { t: "write docs".padEnd(34) },
      { t: "  13d", s: "warning" },
      { t: "  omp-stash", s: "accent" },
      { t: "  feat/ui", s: "success" },
    ],
  ]);
});

test("the selected row is bold on the status line's dark background", () => {
  const rows = rowsOf([{ text: "fix", age: "2h", place: "proj", branch: "main", selected: true, hits: [] }]);

  expect(rows).toEqual([
    [
      { t: "fix", s: "strong statusLineBg" },
      { t: "  2h", s: "warning statusLineBg" },
      { t: "  proj", s: "accent statusLineBg" },
      { t: "  main", s: "success statusLineBg" },
    ],
  ]);
});

test("a draft wider than the room beside its details ends with an ellipsis", () => {
  const rows = rowsOf([{ text: "a".repeat(40), age: "2h", place: "p", selected: false, hits: [] }], 40);

  expect(rows[0][0]).toEqual({ t: `${"a".repeat(26)}…` });
});

test("a draft keeps a readable width on a terminal too narrow for its details", () => {
  const rows = rowsOf([{ text: "a".repeat(40), age: "2h", place: "p", selected: false, hits: [] }], 20);

  expect(rows[0][0]).toEqual({ t: `${"a".repeat(19)}…` });
});

function rowsOf(rows: PickerSnapshot["rows"], columns = 80) {
  return draftRowsOf(rows, columns, new MeasuredTextCutter(Bun.stringWidth));
}
