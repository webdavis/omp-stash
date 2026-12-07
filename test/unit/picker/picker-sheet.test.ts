import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { pickerSheetOf } from "../../../src/picker/picker-sheet.ts";
import type { PickerHint, PickerSnapshot } from "../../../src/picker/picker.ts";

test("the title names the stash and the scope", () => {
  const sheet = sheetOf({ scope: "project" });

  expect(sheet.title).toBe("stash · project");
});

function sheetOf(snapshot: Partial<PickerSnapshot> = {}, hints: PickerHint[] = []) {
  return pickerSheetOf(
    { scope: "path", query: "", cursor: 0, rows: [], ...snapshot },
    hints,
    80,
    new MeasuredTextCutter(Bun.stringWidth),
  );
}
