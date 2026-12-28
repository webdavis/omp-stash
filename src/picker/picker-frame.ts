import { countRowOf } from "./count-row.ts";
import { draftListOf, draftListWidthOf, draftRowCountOf } from "./draft-rows.ts";
import { editRowsOf } from "./edit-rows.ts";
import { emptyRowsOf } from "./empty-rows.ts";
import { boxOf } from "./frame-box.ts";
import type { Glyphs } from "./glyphs.ts";
import { fullKeyTableOf } from "./key-table.ts";
import { keyRowOf } from "./key-row.ts";
import { BODY_TOP, CONTENT_LEFT, listRegionsOf } from "./list-regions.ts";
import type { ListWindow } from "./list-window.ts";
import type { Markdown } from "./markdown.ts";
import type { PickerHint, PickerPreview, PickerSnapshot } from "./picker.ts";
import type { TerminalSize } from "./picker-sheet.ts";
import { previewBelowHeightOf } from "./preview-below.ts";
import { previewRowsOf } from "./preview-rows.ts";
import type { PointerRegion } from "./pointer.ts";
import { scopeTabPlacesOf, scopeTabsOf } from "./scope-tabs.ts";
import { searchRowOf } from "./search-row.ts";
import { sideBySideOf } from "./side-by-side.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";
import type { TextWindow } from "./text-window.ts";

export type PickerFrame = { rows: Span[][]; width: number; previewMax: number; regions: PointerRegion[] };

const TITLE = "stash";
const FADED = "faint";
const FRAME_CELLS = 4;
const NARROWEST_INNER = 24;
const ROWS_KEPT_FOR_THE_PROMPT = 6;
const CHROME_ROWS = 6;
const FEWEST_BODY_ROWS_BESIDE_ALL_KEYS = 4;
const MOST_LISTED = 10;
const FEWEST_COLUMNS_FOR_SIDE_BY_SIDE = 80;
const LIST_SHARE_BESIDE_PREVIEW = 0.45;
const COLUMN_LINE_CELLS = 3;
const MOST_ROWS_BESIDE_PREVIEW = 12;
const FEWEST_ROWS_BESIDE_PREVIEW = 2;
const TABS_AND_DIVIDER_ROWS = 2;

export function pickerFrameOf(
  snapshot: PickerSnapshot,
  hints: PickerHint[],
  size: TerminalSize,
  cutter: TextCutter,
  glyphs: Glyphs,
  window: ListWindow,
  markdown: Markdown,
  textWindow: TextWindow,
): PickerFrame {
  const room = size.columns - FRAME_CELLS;
  const bodyMaxBeside = (keys: Span[][]) => size.rows - ROWS_KEPT_FOR_THE_PROMPT - CHROME_ROWS - keys.length;
  const help = snapshot.help && !snapshot.editing;
  const allKeys = help ? fullKeyTableOf(hints, room, cutter) : [];
  const keys = help && bodyMaxBeside(allKeys) >= FEWEST_BODY_ROWS_BESIDE_ALL_KEYS ? allKeys : [keyRowOf(hints)];
  const bodyMax = bodyMaxBeside(keys);
  const tabsFor = (width: number) => scopeTabsOf(snapshot.scopes, snapshot.scope, glyphs.preset(), width, cutter);
  const keyOf = (does: string) => hints.find((hint) => hint.does === does)?.key ?? "";
  const empty = snapshot.empty ? emptyRowsOf(snapshot.empty, snapshot.query, snapshot.scope, keyOf("scope")) : [];
  const widthOf = (row: Span[]) => row.reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
  const needed = [draftListWidthOf(snapshot.scoped, cutter), ...[...keys, tabsFor(Infinity), ...empty].map(widthOf)];
  const inner = snapshot.preview ? room : Math.min(room, Math.max(NARROWEST_INNER, ...needed));
  const chosen = Math.max(
    0,
    snapshot.rows.findIndex((row) => row.selected),
  );
  const firstOfChosen = snapshot.rows.slice(0, chosen).reduce((sum, row) => sum + draftRowCountOf(row), 0);
  const lastOfChosen = firstOfChosen + (snapshot.rows[chosen] ? draftRowCountOf(snapshot.rows[chosen]) : 1) - 1;
  const owners = snapshot.rows.flatMap((row, index) => Array.from({ length: draftRowCountOf(row) }, () => index));
  const listOf = (width: number, listed: number) => {
    if (snapshot.empty) return { rows: empty, owners: [] };
    const list = draftListOf(snapshot.rows, width, keyOf("undo"), cutter);
    const top = window.topFor(firstOfChosen, lastOfChosen, list.length, listed);
    return { rows: list.slice(top, top + listed), owners: owners.slice(top, top + listed) };
  };
  const search = searchRowOf(snapshot.query, snapshot.cursor, inner, cutter);
  const head = [
    snapshot.editing ? [{ t: search.map((span) => span.t).join(""), s: FADED }] : search,
    countRowOf(snapshot.rows.length, snapshot.total, snapshot.rows.filter((row) => row.marked).length),
  ];
  const previewOf = (preview: PickerPreview, width: number, height: number) =>
    snapshot.editing
      ? editRowsOf(preview, snapshot.editing, width, height, glyphs, cutter, textWindow)
      : previewRowsOf(preview, snapshot.query, width, height, glyphs, cutter, markdown);
  const frameOf = (
    body: Span[][][],
    regions: PointerRegion[],
    previewMax = 0,
    split?: { section: number; column: number },
  ) => ({
    rows: boxOf(TITLE, [head, ...body, keys], inner, glyphs.preset(), cutter, split),
    width: inner + FRAME_CELLS,
    previewMax,
    regions,
  });
  if (snapshot.preview && size.columns >= FEWEST_COLUMNS_FOR_SIDE_BY_SIDE) {
    const height = Math.max(FEWEST_ROWS_BESIDE_PREVIEW, Math.min(bodyMax, MOST_ROWS_BESIDE_PREVIEW));
    const listWidth = Math.floor(inner * LIST_SHARE_BESIDE_PREVIEW);
    const previewWidth = inner - listWidth - COLUMN_LINE_CELLS;
    const list = listOf(listWidth, Math.min(height - 1, MOST_LISTED));
    const preview = previewOf(snapshot.preview, previewWidth, height);
    const tabs = tabsFor(listWidth);
    const body = sideBySideOf(list.rows, tabs, preview.rows, listWidth, previewWidth, height, glyphs.preset(), cutter);
    const previewLeft = CONTENT_LEFT + listWidth + COLUMN_LINE_CELLS;
    const tabPlaces = scopeTabPlacesOf(snapshot.scopes, glyphs.preset(), listWidth, cutter);
    const regions = [
      ...listRegionsOf(list.owners, listWidth, height - 1, tabPlaces, BODY_TOP + height - 1),
      { top: BODY_TOP, left: previewLeft, width: previewWidth, height, target: { on: "preview" as const } },
    ];
    return frameOf([body], regions, preview.max, { section: 1, column: listWidth + 1 });
  }
  const list = listOf(inner, Math.max(1, Math.min(bodyMax - 1, MOST_LISTED)));
  const tabs = tabsFor(inner);
  const tabPlaces = scopeTabPlacesOf(snapshot.scopes, glyphs.preset(), inner, cutter);
  const listRegions = listRegionsOf(list.owners, inner, list.rows.length, tabPlaces, BODY_TOP + list.rows.length);
  const belowHeight = snapshot.preview ? previewBelowHeightOf(bodyMax, list.rows.length) : 0;
  if (snapshot.preview && belowHeight > 0) {
    const preview = previewOf(snapshot.preview, inner, belowHeight);
    const padding = Array.from({ length: belowHeight - preview.rows.length }, (): Span[] => []);
    const previewTop = BODY_TOP + list.rows.length + TABS_AND_DIVIDER_ROWS;
    const regions = [
      ...listRegions,
      { top: previewTop, left: CONTENT_LEFT, width: inner, height: belowHeight, target: { on: "preview" as const } },
    ];
    return frameOf(
      [
        [...list.rows, tabs],
        [...preview.rows, ...padding],
      ],
      regions,
      preview.max,
    );
  }
  return frameOf([[...list.rows, tabs]], listRegions);
}
