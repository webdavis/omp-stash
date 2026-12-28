import { expect, test } from "bun:test";
import { FollowingListWindow } from "../../../src/picker/following-list-window.ts";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerHint, PickerPreview, PickerRow, PickerSnapshot } from "../../../src/picker/picker.ts";
import { pickerFrameOf, type PickerFrame } from "../../../src/picker/picker-frame.ts";
import { targetAt } from "../../../src/picker/pointer.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { MarkdownSpy } from "../../helpers/markdown-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);
const HINTS: PickerHint[] = [
  { key: "↑/↓", does: "move" },
  { key: "enter", does: "insert", compact: true },
  { key: "ctrl-minus", does: "undo" },
  { key: "ctrl-space", does: "scope" },
  { key: "esc", does: "close", compact: true },
  { key: "ctrl-/", does: "all keys", compact: true },
];
const PREVIEW: PickerPreview = {
  text: "the chosen draft",
  hits: [],
  age: "2m",
  place: "p",
  path: "~/p",
  time: "today 14:32",
  scroll: 0,
  raw: true,
};
const TABS_WIDTH = " This folder 3 ".length + " This project 3 ".length + " Everywhere 3 ".length + 2;

function row(text: string, selected = false): PickerRow {
  return { text, age: "2m", place: "p", selected, hits: [] };
}

function drafts(count: number, chosen = 0): PickerRow[] {
  return Array.from({ length: count }, (_, index) => row(`draft ${index}`, index === chosen));
}

function snapshotOf(rows: PickerRow[], more: Partial<PickerSnapshot> = {}): PickerSnapshot {
  return {
    scope: "path",
    scopes: [
      { scope: "path", count: 3 },
      { scope: "project", count: 3 },
      { scope: "all", count: 3 },
    ],
    query: "",
    cursor: 0,
    rows,
    total: rows.length,
    scoped: rows,
    help: false,
    ...more,
  };
}

function texts(frame: PickerFrame): string[] {
  return frame.rows.map((spans) => spans.map((span) => span.t).join(""));
}

test("the box is as wide as its widest content needs", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([row("x".repeat(60))]), 100, 24);

  expect(frame.width).toBe(4 + 2 + 60 + 4 + 3);
});

test("a box with short drafts is as wide as its scope tabs", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([row("short")]), 100, 24);

  expect(frame.width).toBe(4 + TABS_WIDTH);
});

test("the box keeps the width of the scope's drafts while the filter hides the widest", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(
    snapshotOf([row("short")], { query: "sh", scoped: [row("short"), row("x".repeat(60))] }),
    100,
    24,
  );

  expect(frame.width).toBe(4 + 2 + 60 + 4 + 3);
});

test("the box never grows wider than the terminal", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([row("x".repeat(60))]), 50, 24);

  expect(frame.width).toBe(50);
});

test("every row of the box is as wide as the box", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(3)), 100, 24);

  expect(new Set(texts(frame).map((text) => Bun.stringWidth(text)))).toEqual(new Set([frame.width]));
});

test("the box stacks the title, the filter, the count, the drafts, the tabs and the keys", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([row("one", true), row("two")], { total: 3 }), 100, 24);

  expect(texts(frame).map((text) => text.replace(/ +│$/, "").replace(/─+/g, "─"))).toEqual([
    "╭ stash ─╮",
    "│ >   type to filter",
    "│   2/3",
    "├─┤",
    "│ ▌ one  2m  p",
    "│   two  2m  p",
    "│  This folder 3   This project 3   Everywhere 3",
    "├─┤",
    "│ enter insert     esc close     ctrl-/ all keys",
    "╰─╯",
  ]);
});

test("the count adds how many listed drafts are marked", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([{ ...row("one", true), marked: true }, row("two")], { total: 3 }), 100, 24);

  expect(texts(frame)[2]).toStartWith("│   2/3 (1) ");
});

test("the list shows at most ten drafts, leaving six rows for the prompt", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(15)), 100, 24);

  expect(frame.rows.length).toBe(6 + 10 + 1 + 1);
});

test("a short terminal shows fewer drafts", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(15)), 100, 16);

  expect(frame.rows.length).toBe(16 - 6);
});

test("the list scrolls to keep the chosen draft in view", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(15, 12)), 100, 24);

  expect(texts(frame)[4]).toStartWith("│   draft 3 ");
});

test("the full key table shows in place of the short key row", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(2), { help: true }), 100, 24);

  expect(texts(frame).at(-2)).toStartWith("│ ctrl-/ fewer keys");
});

test("a terminal too short for the full key table keeps the short key row", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(2), { help: true }), 100, 17);

  expect(texts(frame).at(-2)).toStartWith("│ enter insert");
});

test("an empty list says why in place of the drafts", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf([], { query: "zzz", empty: "no match" }), 100, 24);

  expect(texts(frame).slice(4, 6)).toEqual([
    `│   No draft matches "zzz".`.padEnd(frame.width - 1) + "│",
    `│   backspace widens the filter, ctrl-space looks everywhere.`.padEnd(frame.width - 1) + "│",
  ]);
});

test("a terminal of 80 columns or more puts the preview beside the list", () => {
  const { frameOf } = makeSUT();

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 80, 30));

  const line = rows[4].indexOf("│", 2);
  expect([rows[3][line], rows.at(-3)?.[line]]).toEqual(["┬", "┴"]);
  expect(rows[4].slice(line + 1)).toStartWith("  <time> 2m ago");
});

test("the rows beside the preview are at most twelve, with the tabs last", () => {
  const { frameOf } = makeSUT();

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 80, 30));

  expect(rows.length).toBe(6 + 12 + 1);
  expect(rows[4 + 11]).toContain("Folder 3");
});

test("beside the preview the tabs shorten their names to fit the list's column", () => {
  const { frameOf } = makeSUT();

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 90, 30));

  const tabs = rows[4 + 11];
  expect(tabs.slice(2, tabs.indexOf("│", 2)).trim()).toBe("Folder 3   Project 3   All 3");
});

test("a short terminal keeps six rows for the prompt beside the preview too", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 80, 20);

  expect(frame.rows.length).toBe(20 - 6);
});

test("the frame says how far the preview beside the list can scroll", () => {
  const { frameOf } = makeSUT();
  const text = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join("\n");

  const frame = frameOf(snapshotOf(drafts(2), { preview: { ...PREVIEW, text } }), 80, 30);

  expect(frame.previewMax).toBe(30 - 9);
});

test("a frame without a preview cannot scroll one", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(2)), 80, 30);

  expect(frame.previewMax).toBe(0);
});

test("a terminal under 80 columns puts the preview below the list and its tabs", () => {
  const { frameOf } = makeSUT();

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 79, 24));

  expect(rows.slice(4, 15).map((row) => row.replace(/ +│$/, "").replace(/─+/g, "─"))).toEqual([
    "│ ▌ draft 0  2m  p",
    "│   draft 1  2m  p",
    "│  This folder 3   This project 3   Everywhere 3",
    "├─┤",
    "│  <time> 2m ago   ▣ p   ≡ 1 line",
    expect.stringMatching(/^│ <folder> {2}~\/p +today 14:32$/),
    "│",
    "│ the chosen draft",
    "│",
    "│",
    "├─┤",
  ]);
});

test("the frame says how far the preview below the list can scroll", () => {
  const { frameOf } = makeSUT();
  const text = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join("\n");

  const frame = frameOf(snapshotOf(drafts(2), { preview: { ...PREVIEW, text } }), 79, 24);

  expect(frame.previewMax).toBe(30 - 3);
});

test("a terminal too short for the preview below the list leaves it out", () => {
  const { frameOf } = makeSUT();

  const frame = frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 79, 18);

  expect(texts(frame).some((row) => row.includes("<time>"))).toBe(false);
});

test("the box fills the terminal's width while the preview shows", () => {
  const { frameOf } = makeSUT();

  const widths = [100, 70].map((columns) => frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), columns, 30).width);

  expect(widths).toEqual([100, 70]);
});

test("the chosen draft shows with its matching line when the list scrolls to it", () => {
  const { frameOf } = makeSUT();
  const rows = drafts(6, 5).map((row) => ({ ...row, line: { number: 2, text: `line of ${row.text}`, hits: [] } }));

  const shown = texts(frameOf(snapshotOf(rows), 100, 24)).slice(4, 14);

  expect(shown.slice(-2).map((row) => row.trim())).toEqual([
    expect.stringMatching(/^│ ▌ draft 5/),
    expect.stringMatching(/^│ ▌ {3}↳ {2}2 line of draft 5/),
  ]);
});

test("an edited draft shows in the preview after its mode's tag", () => {
  const { frameOf } = makeSUT();
  const editing = { text: "the chosen draft, edited", cursor: 0, mode: "insert", pending: "", discard: false } as const;

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW, editing }), 80, 30));

  expect(rows[4]).toContain("│  ✎ INSERT   <time> 2m ago");
  expect(rows[7]).toContain("│ the chosen draft, edited");
});

test("the filter fades while a draft is edited", () => {
  const { frameOf } = makeSUT();
  const editing = { text: "the chosen draft", cursor: 0, mode: "plain", pending: "", discard: false } as const;

  const filter = frameOf(snapshotOf(drafts(2), { preview: PREVIEW, editing, query: "ab", cursor: 1 }), 80, 30).rows[1];

  expect(filter.slice(1, -1)).toEqual([
    { t: "> ab", s: "faint bg:fill" },
    { t: expect.stringMatching(/^ +$/), s: "bg:fill" },
  ]);
});

test("an edit shows the short key row even while all keys show", () => {
  const { frameOf } = makeSUT();
  const editing = { text: "the chosen draft", cursor: 0, mode: "plain", pending: "", discard: false } as const;

  const rows = texts(frameOf(snapshotOf(drafts(2), { preview: PREVIEW, editing, help: true }), 80, 30));

  expect(rows.at(-2)).toContain("enter insert     esc close     ctrl-/ all keys");
});

test("the frame says which draft, tab or part of the list each cell belongs to", () => {
  const { frameOf } = makeSUT();

  const { regions } = frameOf(snapshotOf(drafts(2)), 100, 24);

  expect([
    targetAt(regions, 4, 2),
    targetAt(regions, 5, 30),
    targetAt(regions, 6, 2),
    targetAt(regions, 6, 2 + 16),
    targetAt(regions, 6, 2 + 33),
    targetAt(regions, 6, 2 + 15),
    targetAt(regions, 3, 2),
    targetAt(regions, 4, 1),
  ]).toEqual([
    { on: "row", index: 0 },
    { on: "row", index: 1 },
    { on: "tab", scope: "path" },
    { on: "tab", scope: "project" },
    { on: "tab", scope: "all" },
    undefined,
    undefined,
    undefined,
  ]);
});

test("the cells of a scrolled list belong to the drafts they show, both rows of a draft with its matching line", () => {
  const { frameOf } = makeSUT();
  const rows = drafts(15, 14).map((row, index) =>
    index === 14 ? { ...row, line: { number: 3, text: "deep", hits: [0] } } : row,
  );

  const { regions } = frameOf(snapshotOf(rows), 100, 24);

  expect([4, 12, 13].map((row) => targetAt(regions, row, 3))).toEqual([
    { on: "row", index: 6 },
    { on: "row", index: 14 },
    { on: "row", index: 14 },
  ]);
});

test("beside the preview, the cells belong to the drafts, the blank list rows, the tabs and the preview", () => {
  const { frameOf } = makeSUT();

  const { regions } = frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 80, 30);

  expect([
    targetAt(regions, 5, 3),
    targetAt(regions, 9, 3),
    targetAt(regions, 15, 3),
    targetAt(regions, 4, 39),
    targetAt(regions, 15, 77),
    targetAt(regions, 9, 37),
  ]).toEqual([
    { on: "row", index: 1 },
    { on: "list" },
    { on: "tab", scope: "path" },
    { on: "preview" },
    { on: "preview" },
    undefined,
  ]);
});

test("a click lands on the shortened tab it hits", () => {
  const { frameOf } = makeSUT();

  const { regions } = frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 90, 30);

  expect(targetAt(regions, 15, 26)).toEqual({ on: "tab", scope: "all" });
});

test("below the list, the preview's cells belong to the preview", () => {
  const { frameOf } = makeSUT();

  const { regions } = frameOf(snapshotOf(drafts(2), { preview: PREVIEW }), 79, 24);

  expect([7, 8, 13, 14].map((row) => targetAt(regions, row, 3))).toEqual([
    undefined,
    { on: "preview" },
    { on: "preview" },
    undefined,
  ]);
});

test("a list that says why it is empty has no draft cells", () => {
  const { frameOf } = makeSUT();

  const { regions } = frameOf(snapshotOf([], { empty: "nothing stashed" }), 100, 24);

  expect(targetAt(regions, 4, 3)).toEqual({ on: "list" });
});

function makeSUT() {
  const window = new FollowingListWindow();
  const textWindow = new FollowingTextWindow();
  trackForMemoryLeaks(textWindow, "FollowingTextWindow");
  const glyphs = new GlyphsStub();
  const markdown = new MarkdownSpy();
  trackForMemoryLeaks(window, "FollowingListWindow");
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  trackForMemoryLeaks(markdown, "MarkdownSpy");
  const frameOf = (snapshot: PickerSnapshot, columns: number, rows: number) =>
    pickerFrameOf(snapshot, HINTS, { columns, rows }, CUTTER, glyphs, window, markdown, textWindow);
  return { frameOf };
}
