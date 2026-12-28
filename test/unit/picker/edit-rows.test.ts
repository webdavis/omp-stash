import { expect, test } from "bun:test";
import { editRowsOf } from "../../../src/picker/edit-rows.ts";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerEditing, PickerPreview } from "../../../src/picker/picker.ts";
import type { Span } from "../../../src/picker/span.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);
const PREVIEW: PickerPreview = {
  text: "fix the retry loop\nback off",
  hits: [],
  age: "2m",
  place: "app",
  path: "~/app",
  time: "today 14:32",
  scroll: 0,
  raw: false,
};
const EDITING: PickerEditing = {
  text: "fix the retry loop\nback off",
  cursor: 0,
  mode: "insert",
  pending: "",
  discard: false,
};

function texts(rows: Span[][]): string[] {
  return rows.map((spans) => spans.map((span) => span.t).join(""));
}

test.each([
  ["plain", "", " ✎ EDITING "],
  ["insert", "", " ✎ INSERT "],
  ["normal", "2d", " ✎ NORMAL 2d "],
  ["visual", "", " ✎ VISUAL "],
  ["visual-line", "", " ✎ V-LINE "],
  ["replace", "", " ✎ REPLACE "],
] as const)("the tags row starts with the %s mode's tag, then a space and the tags", (mode, pending, tag) => {
  const { rowsOf } = makeSUT();

  const [tags] = rowsOf({ ...EDITING, mode, pending }, 60, 6);

  expect(tags[0]).toEqual({ t: tag, s: "tabOnText bg:tabOn" });
  expect(texts([tags.slice(1)])).toEqual([" " + " <time> 2m ago   ▣ app   ≡ 2 lines "]);
});

test("the text shows from the fourth row with a block cursor on the character under it", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...EDITING, cursor: 4 }, 40, 6).slice(3);

  expect(rows).toEqual([
    [
      { t: "fix ", s: "text" },
      { t: "t", s: "fill bg:caret" },
      { t: "he retry loop", s: "text" },
    ],
    [{ t: "back off", s: "text" }],
  ]);
});

test("a cursor at a line's end is a block on a space after it", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...EDITING, cursor: 18 }, 40, 6).slice(3);

  expect(rows[0]).toEqual([
    { t: "fix the retry loop", s: "text" },
    { t: " ", s: "fill bg:caret" },
  ]);
});

test("a cursor where a long line wraps shows at the end of the row before the wrap", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...EDITING, cursor: 7 }, 10, 8).slice(3);

  expect(rows.slice(0, 2)).toEqual([
    [
      { t: "fix the", s: "text" },
      { t: " ", s: "fill bg:caret" },
    ],
    [{ t: "retry loop", s: "text" }],
  ]);
});

test("vim's visual selection is drawn in the edit tag's colours", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...EDITING, mode: "visual", cursor: 6, selection: { from: 4, to: 7 } }, 40, 6).slice(3);

  expect(rows[0]).toEqual([
    { t: "fix ", s: "text" },
    { t: "the", s: "tabOnText bg:tabOn" },
    { t: " retry loop", s: "text" },
  ]);
});

test("while vim searches, the last row is the search with a caret, and says when nothing matches", () => {
  const { rowsOf } = makeSUT();
  const searching = { ...EDITING, mode: "normal", search: { forward: false, query: "zz", missed: true } } as const;

  const short = rowsOf(searching, 40, 5);
  const rows = rowsOf(searching, 40, 8);

  expect(texts(short.slice(3, 4))).toEqual(["fix the retry loop"]);
  expect(texts(rows.slice(3, 7))).toEqual(["fix the retry loop", "back off", "", ""]);
  expect(rows[7]).toEqual([
    { t: "?zz", s: "text" },
    { t: " ", s: "fill bg:caret" },
    { t: "  no match", s: "match" },
  ]);
});

test("a cursor below the rows that fit scrolls the text only as far as its row", () => {
  const { rowsOf } = makeSUT();
  const text = "one\ntwo\nthree\nfour";

  const rows = rowsOf({ ...EDITING, text, cursor: 14 }, 40, 5).slice(3);

  expect(texts(rows)).toEqual(["three", "four"]);
});

test("vim's scroll request puts the cursor's row where it asks", () => {
  const { rowsOf } = makeSUT();
  const text = "one\ntwo\nthree\nfour";

  const rows = rowsOf({ ...EDITING, text, cursor: 4, scroll: { seq: 1, to: "top" } }, 40, 5).slice(3);

  expect(texts(rows)).toEqual(["two", "three"]);
});

function makeSUT() {
  const glyphs = new GlyphsStub();
  const window = new FollowingTextWindow();
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  trackForMemoryLeaks(window, "FollowingTextWindow");
  const rowsOf = (editing: PickerEditing, width: number, height: number) =>
    editRowsOf(PREVIEW, editing, width, height, glyphs, CUTTER, window).rows;
  return { rowsOf };
}
