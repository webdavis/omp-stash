import { expect, test } from "bun:test";
import { boxOf } from "../../../src/picker/frame-box.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { Span } from "../../../src/picker/span.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);

function texts(rows: Span[][]): string[] {
  return rows.map((row) => row.map((span) => span.t).join(""));
}

test("the box draws its title in the top border and closes with a bottom border", () => {
  const rows = boxOf("stash", [[[{ t: "hi" }]]], 8, "unicode", CUTTER);

  expect(texts(rows)).toEqual(["╭ stash ───╮", "│ hi       │", "╰──────────╯"]);
});

test("a divider splits the box's sections", () => {
  const rows = boxOf("stash", [[[{ t: "a" }]], [[{ t: "b" }], [{ t: "c" }]]], 6, "unicode", CUTTER);

  expect(texts(rows)).toEqual(["╭ stash ─╮", "│ a      │", "├────────┤", "│ b      │", "│ c      │", "╰────────╯"]);
});

test("a section split in two columns joins its column line to the dividers around it", () => {
  const rows = boxOf("stash", [[[{ t: "a" }]], [[{ t: "b  │ c" }]], [[{ t: "d" }]]], 6, "unicode", CUTTER, {
    section: 1,
    column: 3,
  });

  expect(texts(rows).slice(2, 5)).toEqual(["├────┬───┤", "│ b  │ c │", "├────┴───┤"]);
});

test("a row wider than the box is cut to fit", () => {
  const rows = boxOf("stash", [[[{ t: "abc" }, { t: "defgh" }]]], 6, "unicode", CUTTER);

  expect(texts(rows)[1]).toBe("│ abcde… │");
});

test("the ascii icon set draws the box with plain characters", () => {
  const rows = boxOf("stash", [[[{ t: "a" }]], [[{ t: "b" }]]], 6, "ascii", CUTTER);

  expect(texts(rows)).toEqual(["+ stash -+", "| a      |", "+--------+", "| b      |", "+--------+"]);
});

test("the lines are in the line colour and the title in the accent colour, both on the fill", () => {
  const [top] = boxOf("stash", [], 6, "unicode", CUTTER);

  expect(top).toEqual([
    { t: "╭ ", s: "line bg:fill" },
    { t: "stash", s: "accent bold bg:fill" },
    { t: " ─╮", s: "line bg:fill" },
  ]);
});

test("a span without a background is put on the fill, and one with a background keeps it", () => {
  const [, row] = boxOf(
    "stash",
    [[[{ t: "a", s: "muted" }, { t: "b", s: "text bg:selected" }, { t: "c" }]]],
    4,
    "unicode",
    CUTTER,
  );

  expect(row.slice(1, 4)).toEqual([
    { t: "a", s: "muted bg:fill" },
    { t: "b", s: "text bg:selected" },
    { t: "c", s: "bg:fill" },
  ]);
});
