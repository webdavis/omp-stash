import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerPreview } from "../../../src/picker/picker.ts";
import { previewRowsOf } from "../../../src/picker/preview-rows.ts";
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
};

function texts(rows: Span[][]): string[] {
  return rows.map((spans) => spans.map((span) => span.t).join(""));
}

test("the preview stacks the tags, the folder, a blank row and the draft's text", () => {
  const { rowsOf } = makeSUT();

  const rows = texts(rowsOf(PREVIEW, 40, 6));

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

  const rows = texts(rowsOf(PREVIEW, 10, 8)).slice(3);

  expect(rows).toEqual(["fix the", "retry loop", "back off"]);
});

test("the draft's text marks the filter's matches", () => {
  const { rowsOf } = makeSUT();

  const rows = rowsOf({ ...PREVIEW, hits: [4, 5, 21] }, 40, 6).slice(3);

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

  const rows = texts(rowsOf(PREVIEW, 40, 4));

  expect(rows.slice(3)).toEqual(["fix the retry loop"]);
});

function makeSUT() {
  const glyphs = new GlyphsStub();
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  const rowsOf = (preview: PickerPreview, width: number, height: number) =>
    previewRowsOf(preview, width, height, glyphs, CUTTER);
  return { rowsOf };
}
