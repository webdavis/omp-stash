import { expect, test } from "bun:test";
import { keyTableOf } from "../../../src/picker/key-table.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerHint } from "../../../src/picker/picker.ts";

test("a hint shows its key in color, then what it does", () => {
  const table = tableOf([{ key: "enter", does: "insert" }]);

  expect(table).toEqual([
    [
      { t: "enter  ", s: "warning" },
      { t: "insert", s: "muted" },
    ],
  ]);
});

test("the second half of the hints is a column to the right of the first", () => {
  const table = tableOf([
    { key: "enter", does: "insert" },
    { key: "esc", does: "close" },
  ]);

  expect(table).toEqual([
    [
      { t: "enter  ", s: "warning" },
      { t: "insert    ", s: "muted" },
      { t: "esc  ", s: "warning" },
      { t: "close", s: "muted" },
    ],
  ]);
});

function tableOf(hints: PickerHint[]) {
  return keyTableOf(hints, new MeasuredTextCutter(Bun.stringWidth));
}
