import { expect, test } from "bun:test";
import type { Draft } from "../../../src/stash/draft.ts";
import { GuardedDraftReader } from "../../../src/stash/guarded-draft-reader.ts";
import type { ScopeFilter } from "../../../src/stash/scope.ts";
import { DraftReaderSpy } from "../../helpers/draft-reader-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const DRAFT: Draft = { id: 4, text: "kept", origin: {} };
const FAILING = (): Draft[] => {
  throw new Error("read failed");
};

test("constructing it does not message its collaborators", () => {
  const { reader, notices } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("list passes through", () => {
  const { sut, reader } = makeSUT([DRAFT]);

  const drafts = sut.list(EVERYTHING, 2);

  expect(drafts).toEqual([DRAFT]);
  expect(reader.messages).toEqual(["list all 2"]);
});

test("a failing list returns nothing and reports unavailable", () => {
  const { sut, notices } = makeSUT(FAILING);

  const drafts = sut.list(EVERYTHING);

  expect(drafts).toEqual([]);
  expect(notices.messages).toEqual(["unreadable unavailable"]);
});

test("count passes through", () => {
  const { sut, reader } = makeSUT([DRAFT, DRAFT, DRAFT]);

  const count = sut.count(EVERYTHING);

  expect(count).toBe(3);
  expect(reader.messages).toEqual(["count all"]);
});

test("a failing count returns zero and reports it", () => {
  const { sut, notices } = makeSUT(FAILING);

  const count = sut.count(EVERYTHING);

  expect(count).toBe(0);
  expect(notices.messages).toEqual(["unreadable unavailable"]);
});

function makeSUT(drafts: Draft[] | (() => Draft[]) = []) {
  const reader = new DraftReaderSpy(drafts);
  const notices = new StashNoticesSpy();
  const sut = new GuardedDraftReader(reader, notices);
  trackForMemoryLeaks(sut, "GuardedDraftReader");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, reader, notices };
}
