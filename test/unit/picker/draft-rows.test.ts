import { expect, test } from "bun:test";
import { draftRowsOf } from "../../../src/picker/draft-rows.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerSnapshot } from "../../../src/picker/picker.ts";

test("a row shows the draft's first line, then its age, place and branch in their own colors", () => {
  const rows = rowsOf([{ text: "fix the loop\nmore", age: "2h", place: "proj", branch: "main", selected: false }]);

  expect(rows).toEqual([
    [{ t: "fix the loop" }, { t: "  2h", s: "warning" }, { t: "  proj", s: "accent" }, { t: "  main", s: "success" }],
  ]);
});

test("a detail that no row has is left out", () => {
  const rows = rowsOf([{ text: "fix", age: "2h", place: "~/a", selected: false }]);

  expect(rows).toEqual([[{ t: "fix" }, { t: "  2h", s: "warning" }, { t: "  ~/a", s: "accent" }]]);
});

function rowsOf(rows: PickerSnapshot["rows"], columns = 80) {
  return draftRowsOf(rows, columns, new MeasuredTextCutter(Bun.stringWidth));
}
