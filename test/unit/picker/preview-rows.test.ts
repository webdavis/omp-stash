import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerPreview } from "../../../src/picker/picker.ts";
import { previewRowsOf } from "../../../src/picker/preview-rows.ts";
import type { Span } from "../../../src/picker/span.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { MarkdownSpy } from "../../helpers/markdown-spy.ts";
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
  raw: true,
};

function texts(rows: Span[][]): string[] {
  return rows.map((spans) => spans.map((span) => span.t).join(""));
}

test("the preview stacks the tags, the folder, a blank row and the draft's text", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf(PREVIEW, 40, 6).rows);

  expect(rows.map((row) => row.trimEnd())).toEqual([
    " <time> 2m ago   ▣ app   ≡ 2 lines",
    "<folder>  ~/app              today 14:32",
    "",
    "fix the retry loop",
    "back off",
  ]);
});

test("the draft's text wraps to the preview's width", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf(PREVIEW, 10, 8).rows).slice(3);

  expect(rows).toEqual(["fix the", "retry loop", "back off"]);
});

test("the draft's text marks the filter's matches", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...PREVIEW, hits: [4, 5, 21] }, 40, 6).rows.slice(3);

  expect(rows).toEqual([
    [
      { t: "fix ", s: "text" },
      { t: "th", s: "match bold" },
      { t: "e retry loop", s: "text" },
    ],
    [
      { t: "ba", s: "text" },
      { t: "c", s: "match bold" },
      { t: "k off", s: "text" },
    ],
  ]);
});

test("the preview shows only as many rows as its height", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf(PREVIEW, 40, 4).rows);

  expect(rows.slice(3)).toEqual(["fix the retry loop"]);
});

test("a scrolled preview starts the draft's text that many rows down", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf({ ...PREVIEW, scroll: 1 }, 10, 5).rows);

  expect(rows.slice(3)).toEqual(["retry loop", "back off"]);
});

test("the preview can scroll until the last row of the text shows", () => {
  const { rowsOf } = makeSUT();

  const { max } = rowsOf(PREVIEW, 10, 4);

  expect(max).toBe(2);
});

test("a text that fits cannot scroll", () => {
  const { rowsOf } = makeSUT();

  const { max } = rowsOf(PREVIEW, 40, 6);

  expect(max).toBe(0);
});

test("a preview with more text than fits says which row of how many shows last", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...PREVIEW, scroll: 1 }, 10, 4).rows;

  expect(rows[2]).toEqual([{ t: "       " }, { t: "2/3", s: "count" }]);
});

test("a preview scrolled past what its text needs shows the last rows", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf({ ...PREVIEW, scroll: 5 }, 10, 5).rows);

  expect(rows.slice(2)).toEqual(["       3/3", "retry loop", "back off"]);
});

test("a drawn preview shows the draft's text as omp draws a reply, at the preview's width", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...PREVIEW, raw: false }, 40, 6).rows.slice(3);

  expect(rows).toEqual([[{ t: 'markdown "fix the retry loop\\nback off" 40 []', s: "raw" }]]);
});

test("a drawn preview marks each run of the draft's text that equals a filter word", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...PREVIEW, raw: false }, 40, 6, "RETRY zzz").rows.slice(3);

  expect(rows).toEqual([[{ t: 'markdown "fix the retry loop\\nback off" 40 ["retry"]', s: "raw" }]]);
});

function makeSUT() {
  const glyphs = new GlyphsStub();
  const markdown = new MarkdownSpy();
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  trackForMemoryLeaks(markdown, "MarkdownSpy");
  const rowsOf = (preview: PickerPreview, width: number, height: number, query = "") =>
    previewRowsOf(preview, query, width, height, glyphs, CUTTER, markdown);
  return { rowsOf };
}
