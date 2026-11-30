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

test("a draft that does not match is dropped", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "fix bug"), draft(2, "other")];

  const ranked = sut.rank(drafts, "fb");

  expect(ranked.map(({ id }) => id)).toEqual([1]);
});

test("a query matches its letters in order", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "bug fix"), draft(2, "fix bug")];

  const ranked = sut.rank(drafts, "fb");

  expect(ranked.map(({ id }) => id)).toEqual([2]);
});

test("case is ignored", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "Fix Bug")];

  const ranked = sut.rank(drafts, "fB");

  expect(ranked.map(({ id }) => id)).toEqual([1]);
});

test("every word of the query must match", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "fix the bug"), draft(2, "fix only")];

  const ranked = sut.rank(drafts, "bug fix");

  expect(ranked.map(({ id }) => id)).toEqual([1]);
});

test("a tighter match ranks first", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "a-x-b"), draft(2, "ab")];

  const ranked = sut.rank(drafts, "ab");

  expect(ranked.map(({ id }) => id)).toEqual([2, 1]);
});

test("equal matches keep newest first", () => {
  const { sut } = makeSUT();
  const drafts = [draft(2, "ab"), draft(1, "ab")];

  const ranked = sut.rank(drafts, "ab");

  expect(ranked.map(({ id }) => id)).toEqual([2, 1]);
});

function draft(id: number, text: string): Draft {
  return { id, text, origin: {} };
}

function makeSUT() {
  const sut = new SubsequenceDraftRanker();
  trackForMemoryLeaks(sut, "SubsequenceDraftRanker");
  return { sut };
}
