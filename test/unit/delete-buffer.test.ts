import { expect, test } from "bun:test";
import { DeleteBuffer } from "../../src/delete-buffer.ts";
import type { Draft } from "../../src/draft.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("nothing is pending at first", () => {
  const { sut } = makeSUT();

  const ids = sut.ids();

  expect(ids).toEqual([]);
});

function draft(id: number): Draft {
  return { id, text: `draft ${id}`, origin: {} };
}

function makeSUT() {
  const sut = new DeleteBuffer();
  trackForMemoryLeaks(sut, "DeleteBuffer");
  return { sut };
}
