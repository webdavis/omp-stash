import { countRowOf } from "./count-row.ts";
import { draftListOf, draftListWidthOf } from "./draft-rows.ts";
import { emptyRowsOf } from "./empty-rows.ts";
import { boxOf } from "./frame-box.ts";
import type { Glyphs } from "./glyphs.ts";
import { fullKeyTableOf } from "./key-table.ts";
import { keyRowOf } from "./key-row.ts";
import type { ListWindow } from "./list-window.ts";
import type { PickerHint, PickerSnapshot } from "./picker.ts";
import type { TerminalSize } from "./picker-sheet.ts";
import { scopeTabsOf } from "./scope-tabs.ts";
import { searchRowOf } from "./search-row.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export type PickerFrame = { rows: Span[][]; width: number };

const TITLE = "stash";
const FRAME_CELLS = 4;
const NARROWEST_INNER = 24;
const ROWS_KEPT_FOR_THE_PROMPT = 6;
const CHROME_ROWS = 6;
const FEWEST_BODY_ROWS_BESIDE_ALL_KEYS = 4;
const MOST_LISTED = 10;

export function pickerFrameOf(
  snapshot: PickerSnapshot,
  hints: PickerHint[],
  size: TerminalSize,
  cutter: TextCutter,
  glyphs: Glyphs,
  window: ListWindow,
): PickerFrame {
  const room = size.columns - FRAME_CELLS;
  const bodyMaxBeside = (keys: Span[][]) => size.rows - ROWS_KEPT_FOR_THE_PROMPT - CHROME_ROWS - keys.length;
  const allKeys = snapshot.help ? fullKeyTableOf(hints, room, cutter) : [];
  const keys =
    snapshot.help && bodyMaxBeside(allKeys) >= FEWEST_BODY_ROWS_BESIDE_ALL_KEYS ? allKeys : [keyRowOf(hints)];
  const listed = Math.max(1, Math.min(bodyMaxBeside(keys) - 1, MOST_LISTED));
  const tabs = scopeTabsOf(snapshot.scopes, snapshot.scope, glyphs.preset());
  const keyOf = (does: string) => hints.find((hint) => hint.does === does)?.key ?? "";
  const empty = snapshot.empty ? emptyRowsOf(snapshot.empty, snapshot.query, snapshot.scope, keyOf("scope")) : [];
  const widthOf = (row: Span[]) => row.reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
  const needed = [draftListWidthOf(snapshot.rows, cutter), ...[...keys, tabs, ...empty].map(widthOf)];
  const inner = Math.min(room, Math.max(NARROWEST_INNER, ...needed));
  const chosen = Math.max(
    0,
    snapshot.rows.findIndex((row) => row.selected),
  );
  const top = window.topFor(chosen, chosen, snapshot.rows.length, listed);
  const list = snapshot.empty
    ? empty
    : draftListOf(snapshot.rows, inner, keyOf("undo"), cutter).slice(top, top + listed);
  const head = [
    searchRowOf(snapshot.query, snapshot.cursor, inner, cutter),
    countRowOf(snapshot.rows.length, snapshot.total),
  ];
  const rows = boxOf(TITLE, [head, [...list, tabs], keys], inner, glyphs.preset(), cutter);
  return { rows, width: inner + FRAME_CELLS };
}
