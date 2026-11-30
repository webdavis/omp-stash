import { expect, test } from "bun:test";
import { SubsequenceDraftRanker } from "../../src/subsequence-draft-ranker.ts";
import type { Draft } from "../../src/draft.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("an empty query keeps the order", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "alpha"), draft(2, "beta")];

  const ranked = sut.rank(drafts, "");

  expect(ranked.map(({ id }) => id)).toEqual([1, 2]);
});

function draft(id: number, text: string): Draft {
  return { id, text, origin: {} };
}

function makeSUT() {
  const sut = new SubsequenceDraftRanker();
  trackForMemoryLeaks(sut, "SubsequenceDraftRanker");
  return { sut };
}
