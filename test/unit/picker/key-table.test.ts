import { expect, test } from "bun:test";
import { fullKeyTableOf } from "../../../src/picker/key-table.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerHint } from "../../../src/picker/picker.ts";

const HINTS: PickerHint[] = [
  { key: "↑/↓", does: "move" },
  { key: "enter", does: "insert", compact: true },
  { key: "alt-↑", does: "above" },
  { key: "alt-↓", does: "below" },
  { key: "ctrl-x", does: "delete" },
  { key: "ctrl-minus", does: "undo" },
  { key: "ctrl-space", does: "scope" },
  { key: "esc", does: "close", compact: true },
  { key: "ctrl-/", does: "all keys", compact: true },
];

test("the full table fills its columns top to bottom in two rows when they fit, then offers fewer keys", () => {
  const table = fullKeyTableOf(HINTS, 72, new MeasuredTextCutter(Bun.stringWidth));

  expect(table.map((row) => row.map((span) => span.t).join(""))).toEqual([
    "↑/↓    move      alt-↑  above    ctrl-x      delete    ctrl-space  scope",
    "enter  insert    alt-↓  below    ctrl-minus  undo      esc         close",
    "ctrl-/ fewer keys",
  ]);
});

test("the full table shows each key in the key colour and what it does in muted", () => {
  const [row] = fullKeyTableOf(HINTS.slice(0, 2), 72, new MeasuredTextCutter(Bun.stringWidth));

  expect(row).toEqual([
    { t: "↑/↓    ", s: "key" },
    { t: "move", s: "muted" },
  ]);
});

test("the full table takes more rows when two rows are too wide, up to five", () => {
  const rows = [71, 10].map((width) => fullKeyTableOf(HINTS, width, new MeasuredTextCutter(Bun.stringWidth)).length);

  expect(rows).toEqual([3 + 1, 5 + 1]);
});
