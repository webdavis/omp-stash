import { expect, test } from "bun:test";
import { fullKeyTableOf, keyTableOf } from "../../../src/picker/key-table.ts";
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

test("the keys and what they do line up down each column", () => {
  const table = tableOf([
    { key: "↑/↓", does: "move" },
    { key: "enter", does: "insert" },
    { key: "ctrl+x", does: "delete" },
    { key: "esc", does: "close" },
  ]);

  expect(table).toEqual([
    [
      { t: "↑/↓    ", s: "warning" },
      { t: "move      ", s: "muted" },
      { t: "ctrl+x  ", s: "warning" },
      { t: "delete", s: "muted" },
    ],
    [
      { t: "enter  ", s: "warning" },
      { t: "insert    ", s: "muted" },
      { t: "esc     ", s: "warning" },
      { t: "close", s: "muted" },
    ],
  ]);
});

function tableOf(hints: PickerHint[]) {
  return keyTableOf(hints, new MeasuredTextCutter(Bun.stringWidth));
}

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
