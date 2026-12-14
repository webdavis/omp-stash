import { expect, test } from "bun:test";
import { draftListOf, draftListWidthOf } from "../../../src/picker/draft-rows.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerRow } from "../../../src/picker/picker.ts";
import type { Span } from "../../../src/picker/span.ts";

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

test("a marked draft shows a dot in the bar's colour after the bar's cell", () => {
  const [plain, chosen] = listOf(
    [
      { ...ROW, marked: true },
      { ...ROW, marked: true, selected: true },
    ],
    30,
  );

  expect(plain[0]).toEqual({ t: " •", s: "bar" });
  expect(chosen[0]).toEqual({ t: "▌•", s: "bar bg:selected" });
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

test("a draft that matches below its first line shows that line under it, with its number and matches", () => {
  const line = { number: 3, text: "the fix", hits: [4, 5, 6] };

  const rows = listOf([{ ...ROW, line }], 30);

  expect(rows[1]).toEqual([
    { t: "  " },
    { t: "  ↳  3 ", s: "faint" },
    { t: "the ", s: "label" },
    { t: "fix", s: "match bold" },
    { t: " ".repeat(14) },
  ]);
});

test("the chosen draft's matching line has the bar and the selected background", () => {
  const line = { number: 2, text: "the fix", hits: [] };

  const rows = listOf([{ ...ROW, selected: true, line }], 30);

  expect(rows[1].slice(0, 3)).toEqual([
    { t: "▌ ", s: "bar bg:selected" },
    { t: "  ↳  2 ", s: "faint bg:selected" },
    { t: "the fix", s: "label bg:selected" },
  ]);
});

test("a matching line wider than the room shows the part around its first match, cut at both ends", () => {
  const text = `${"a".repeat(30)}fix${"b".repeat(30)}`;
  const line = { number: 12, text, hits: [30, 31, 32] };

  const rows = listOf([{ ...ROW, line }], 20);

  expect(texts(rows)[1]).toBe(`    ↳ 12 …${"a".repeat(3)}fix${"b".repeat(3)}…`);
});

test("a matching line of wide characters is cut to the room in cells, around its first match", () => {
  const text = `${"漢".repeat(30)}fix${"漢".repeat(30)}`;
  const line = { number: 12, text, hits: [30, 31, 32] };

  const rows = listOf([{ ...ROW, line }], 20);

  expect(texts(rows)[1]).toBe("    ↳ 12 …漢fix漢漢…");
  expect(rows[1]).toContainEqual({ t: "fix", s: "match bold" });
});

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);

function listOf(rows: PickerRow[], width: number) {
  return draftListOf(rows, width, "ctrl-minus", CUTTER);
}

function texts(rows: Span[][]): string[] {
  return rows.map((row) => row.map((span) => span.t).join(""));
}
