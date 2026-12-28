import { expect, test } from "bun:test";
import { SubsequenceDraftRanker } from "../../../src/picker/subsequence-draft-ranker.ts";
import type { Draft, Origin } from "../../../src/draft/draft.ts";
import { draft } from "../../helpers/drafts.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("an empty query keeps the order", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "alpha"), draft(2, "beta")];

  const ranked = sut.rank(drafts, "");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([1, 2]);
});

test("a draft that does not match is dropped", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "fix bug"), draft(2, "other")];

  const ranked = sut.rank(drafts, "fb");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([1]);
});

test("a query matches its letters in order", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "bug fix"), draft(2, "fix bug")];

  const ranked = sut.rank(drafts, "fb");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([2]);
});

test("case is ignored", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "Fix Bug")];

  const ranked = sut.rank(drafts, "fB");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([1]);
});

test("every word of the query must match", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "fix the bug"), draft(2, "fix only")];

  const ranked = sut.rank(drafts, "bug fix");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([1]);
});

test("a tighter match ranks first", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "a-x-b"), draft(2, "ab")];

  const ranked = sut.rank(drafts, "ab");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([2, 1]);
});

test("equal matches keep newest first", () => {
  const { sut } = makeSUT();
  const drafts = [draft(2, "ab"), draft(1, "ab")];

  const ranked = sut.rank(drafts, "ab");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([2, 1]);
});

test("each draft says which offsets of its text the query's letters land on", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "Fix the Bug")];

  const ranked = sut.rank(drafts, "bug fx");

  expect(ranked[0].hits).toEqual([0, 2, 8, 9, 10]);
});

test("a letter two words land on is a hit once", () => {
  const { sut } = makeSUT();
  const drafts = [draft(1, "ab")];

  const ranked = sut.rank(drafts, "a ab");

  expect(ranked[0].hits).toEqual([0, 1]);
});

test("an empty query marks no hits", () => {
  const { sut } = makeSUT();

  const ranked = sut.rank([draft(1, "ab")], "");

  expect(ranked[0].hits).toEqual([]);
});

test("a filter word matches a draft's project, branch or folder", () => {
  const { sut } = makeSUT();
  const drafts = [
    placed(1, "try the second fix", { project: { root: "/work/app", name: "app", branch: "login-loop" } }),
    placed(2, "try the second fix", { project: { root: "/work/auth", name: "auth" } }),
    placed(3, "try the second fix", { path: "/work/billing" }),
    placed(4, "try the second fix", { path: "/work/other" }),
  ];

  const ranked = [sut.rank(drafts, "login"), sut.rank(drafts, "auth"), sut.rank(drafts, "bill")];

  expect(ranked.map((list) => list.map(({ draft, hits }) => [draft.id, hits]))).toEqual([
    [[1, []]],
    [[2, []]],
    [[3, []]],
  ]);
});

test("drafts that match in their text come before drafts that need a field", () => {
  const { sut } = makeSUT();
  const drafts = [
    placed(1, "try the second fix", { project: { root: "/work/app", name: "app", branch: "login" } }),
    placed(2, "l o g i n stuff", {}),
  ];

  const ranked = sut.rank(drafts, "login");

  expect(ranked.map(({ draft }) => draft.id)).toEqual([2, 1]);
});

test("one filter word never matches partly in the text and partly in a field", () => {
  const { sut } = makeSUT();
  const drafts = [placed(1, "fix", { project: { root: "/work/app", name: "app", branch: "login" } })];

  const ranked = [sut.rank(drafts, "fixlogin"), sut.rank(drafts, "loginfix"), sut.rank(drafts, "appfix")];

  expect(ranked).toEqual([[], [], []]);
});

function placed(id: number, text: string, origin: Origin): Draft {
  return { id, text, origin };
}

function makeSUT() {
  const sut = new SubsequenceDraftRanker();
  trackForMemoryLeaks(sut, "SubsequenceDraftRanker");
  return { sut };
}
