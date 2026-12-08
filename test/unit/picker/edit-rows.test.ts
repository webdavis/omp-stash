import { expect, test } from "bun:test";
import { editRowsOf } from "../../../src/picker/edit-rows.ts";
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

function makeSUT() {
  const glyphs = new GlyphsStub();
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  const rowsOf = (editing: PickerEditing, width: number, height: number) =>
    editRowsOf(PREVIEW, editing, width, height, glyphs, CUTTER).rows;
  return { rowsOf };
}
