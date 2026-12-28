import { expect, test } from "bun:test";
import { RunPreviewMemory } from "../../../src/picker/run-preview-memory.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("the preview shows until it is remembered as hidden", () => {
  const { sut } = makeSUT();
  const before = sut.shown();

  sut.remember(false);

  expect([before, sut.shown()]).toEqual([true, false]);
});

function makeSUT() {
  const sut = new RunPreviewMemory();
  trackForMemoryLeaks(sut, "RunPreviewMemory");
  return { sut };
}
