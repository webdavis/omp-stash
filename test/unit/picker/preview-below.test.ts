import { expect, test } from "bun:test";
import { previewBelowHeightOf } from "../../../src/picker/preview-below.ts";

test("the preview below the list is six rows high when there is room", () => {
  expect(previewBelowHeightOf(20, 3)).toBe(6);
});

test("the preview below takes the rows left after the list, the tabs and its divider", () => {
  expect(previewBelowHeightOf(11, 4)).toBe(5);
});

test("with fewer than four rows left the preview is not drawn", () => {
  expect(previewBelowHeightOf(8, 3)).toBe(0);
});
