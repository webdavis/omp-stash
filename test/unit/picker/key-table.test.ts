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

function tableOf(hints: PickerHint[]) {
  return keyTableOf(hints, new MeasuredTextCutter(Bun.stringWidth));
}
