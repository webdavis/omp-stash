import { expect, test } from "bun:test";
import type { GlyphPreset } from "../../../src/picker/glyphs.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import type { PickerPreview } from "../../../src/picker/picker.ts";
import { previewTagsOf } from "../../../src/picker/preview-tags.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);
const PREVIEW: PickerPreview = {
  text: "fix the loop\n\nback off",
  hits: [],
  age: "2m",
  place: "app",
  branch: "main",
  path: "~/app",
  time: "today 14:32",
  scroll: 0,
  raw: false,
};

function text(spans: { t: string }[]): string {
  return spans.map((span) => span.t).join("");
}

test("the tags show the age, the project, the branch and the line count on chips", () => {
  const { tagsOf } = makeSUT();

  const tags = tagsOf(PREVIEW, 80);

  expect(tags.slice(0, 3)).toEqual([
    { t: " <time> ", s: "label bg:chip" },
    { t: "2m ago ", s: "value bg:chip" },
    { t: " " },
  ]);
  expect(text(tags)).toBe(" <time> 2m ago   ▣ app   <branch> main   ≡ 3 lines ");
});

test("a draft stashed just now reads now", () => {
  const { tagsOf } = makeSUT();

  const tags = tagsOf({ ...PREVIEW, age: "now" }, 80);

  expect(text(tags)).toStartWith(" <time> now ");
});

test("a one-line draft reads 1 line, and a draft without a branch has no branch tag", () => {
  const { tagsOf } = makeSUT();

  const { branch: _, ...withoutBranch } = PREVIEW;
  const tags = tagsOf({ ...withoutBranch, text: "fix it" }, 80);

  expect(text(tags)).toBe(" <time> 2m ago   ▣ app   ≡ 1 line ");
});

test("the ascii icon set draws the project and the lines with plain characters", () => {
  const { tagsOf } = makeSUT("ascii");

  const tags = tagsOf(PREVIEW, 80);

  expect(text(tags)).toBe(" <time> 2m ago   # app   <branch> main   = 3 lines ");
});

test("tags that do not fit drop from the right", () => {
  const { tagsOf } = makeSUT();

  const tags = tagsOf(PREVIEW, " <time> 2m ago   ▣ app ".length);

  expect(text(tags)).toBe(" <time> 2m ago   ▣ app ");
});

function makeSUT(preset: GlyphPreset = "unicode") {
  const glyphs = new GlyphsStub(preset);
  trackForMemoryLeaks(glyphs, "GlyphsStub");
  const tagsOf = (preview: PickerPreview, width: number) => previewTagsOf(preview, width, glyphs, CUTTER);
  return { tagsOf };
}
