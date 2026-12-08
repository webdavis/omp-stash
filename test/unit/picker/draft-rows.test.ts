import { expect, test } from "bun:test";
import { draftListOf, draftListWidthOf, draftRowsOf } from "../../../src/picker/draft-rows.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerRow, PickerSnapshot } from "../../../src/picker/picker.ts";
import type { Span } from "../../../src/picker/span.ts";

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

const ROW = { text: "fix\nmore", age: "2m", place: "proj", branch: "main", selected: false, hits: [] };

test("a listed draft shows its first line, then its age, place and branch in muted columns", () => {
  const [row] = listOf([ROW], 30);

  expect(row).toEqual([
    { t: "  " },
    { t: "fix", s: "text" },
    { t: "  2m  proj  main", s: "muted" },
    { t: " ".repeat(9) },
  ]);
});

test("the chosen draft has the bar, its text bold in the strong colour, and the selected background", () => {
  const [row] = listOf([{ ...ROW, selected: true }], 30);

  expect(row).toEqual([
    { t: "▌ ", s: "bar bg:selected" },
    { t: "fix", s: "strong bold bg:selected" },
    { t: "  2m  proj  main", s: "muted bg:selected" },
    { t: " ".repeat(9), s: "bg:selected" },
  ]);
});

test("the filter's matches on the first line are bold in the match colour", () => {
  const [row] = listOf([{ ...ROW, text: "fix the bug", hits: [0, 2, 8] }], 40);

  expect(row.slice(1, 7)).toEqual([
    { t: "f", s: "match bold" },
    { t: "i", s: "text" },
    { t: "x", s: "match bold" },
    { t: " the ", s: "text" },
    { t: "b", s: "match bold" },
    { t: "ug", s: "text" },
  ]);
});

test("the first lines line up, and so do the columns after them", () => {
  const rows = listOf(
    [
      { ...ROW, text: "fix the loop", age: "2m", place: "proj" },
      { ...ROW, text: "docs", age: "13d", place: "omp-stash" },
    ],
    60,
  );

  expect(texts(rows)).toEqual([
    "  fix the loop  2m   proj       main".padEnd(60),
    "  docs          13d  omp-stash  main".padEnd(60),
  ]);
});

test("a first line wider than the room ends with an ellipsis", () => {
  const [row] = listOf([{ ...ROW, text: "a".repeat(40), place: "p", branch: undefined }], 20);

  expect(texts([row])).toEqual([`  ${"a".repeat(13)}…  2m`]);
});

test("the branch drops out first and then the place, when the first line would get fewer than 24 cells", () => {
  const draft = { ...ROW, text: "a".repeat(30) };

  const shown = [42, 41, 35].map((width) => texts(listOf([draft], width))[0].trim());

  expect(shown).toEqual([
    `${"a".repeat(23)}…  2m  proj  main`,
    `${"a".repeat(28)}…  2m  proj`,
    `${"a".repeat(28)}…  2m`,
  ]);
});

test("the list needs room for the bar, the widest first line and every column", () => {
  const width = draftListWidthOf([ROW, { ...ROW, text: "longer", place: "p" }], CUTTER);

  expect(width).toBe(2 + 6 + 4 + 6 + 6);
});

test("a deleted draft shows as a faded row that names the key to bring it back", () => {
  const [row] = listOf([{ ...ROW, deleted: true }], 40);

  expect(row).toEqual([
    { t: "  " },
    { t: 'deleted "fix"', s: "label italic" },
    { t: "  " },
    { t: "ctrl-minus", s: "undoKey italic" },
    { t: " undo", s: "label italic" },
    { t: " ".repeat(8) },
  ]);
});

test("a chosen deleted draft keeps the bar and the selected background", () => {
  const [row] = listOf([{ ...ROW, deleted: true, selected: true }], 32);

  expect(row.slice(0, 2)).toEqual([
    { t: "▌ ", s: "bar bg:selected" },
    { t: 'deleted "fix"', s: "label italic bg:selected" },
  ]);
});

test("a deleted draft's first line is cut inside its quotes to leave room for the undo key", () => {
  const [row] = listOf([{ ...ROW, text: "a".repeat(40), deleted: true }], 32);

  expect(texts([row])).toEqual([`  deleted "${"a".repeat(2)}…"  ctrl-minus undo`]);
});

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);

function listOf(rows: PickerRow[], width: number) {
  return draftListOf(rows, width, "ctrl-minus", CUTTER);
}

function texts(rows: Span[][]): string[] {
  return rows.map((row) => row.map((span) => span.t).join(""));
}
