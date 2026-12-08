import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerPreview } from "../../../src/picker/picker.ts";
import { previewFolderRowOf } from "../../../src/picker/preview-folder-row.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);
const LONG = "~/workspaces/.worktrees/omp-stash/feat-focused-picker";
const PREVIEW: PickerPreview = {
  text: "x",
  hits: [],
  age: "2m",
  place: "app",
  path: "~/app",
  time: "today 14:32",
  scroll: 0,
  raw: false,
};

function text(spans: { t: string }[]): string {
  return spans.map((span) => span.t).join("");
}

test("the folder row shows the folder icon, the path, and the exact time at the right edge", () => {
  const { rowOf } = makeSUT();

  const row = rowOf(PREVIEW, 30);

  expect(row).toEqual([
    { t: "<folder>  ", s: "label" },
    { t: "~/app", s: "label" },
    { t: "    " },
    { t: "today 14:32", s: "label" },
  ]);
});

test("a long path keeps its first part and as many of its last parts as fit", () => {
  const { rowOf } = makeSUT();
  const width = "<folder>  ".length + "~/…/feat-focused-picker".length + 2 + "today 14:32".length;

  const row = rowOf({ ...PREVIEW, path: LONG }, width);

  expect(text(row)).toBe("<folder>  ~/…/feat-focused-picker  today 14:32");
});

test("a path whose last part does not fit keeps the end of that part", () => {
  const { rowOf } = makeSUT();

  const row = rowOf({ ...PREVIEW, path: LONG }, 31);

  expect(text(row)).toBe("<folder>  …-picker  today 14:32");
});

test("a draft without a folder shows only its time", () => {
  const { rowOf } = makeSUT();

  const row = rowOf({ ...PREVIEW, path: "" }, 20);

  expect(text(row)).toBe("         today 14:32");
});

function makeSUT() {
  const glyphs = new GlyphsStub();
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  const rowOf = (preview: PickerPreview, width: number) => previewFolderRowOf(preview, width, glyphs, CUTTER);
  return { rowOf };
}
