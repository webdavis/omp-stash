import { expect, test } from "bun:test";
import type { Draft } from "../../src/draft.ts";
import type { DraftReader } from "../../src/draft-reader.ts";
import { GuardedDraftReader } from "../../src/guarded-draft-reader.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const DRAFT: Draft = { id: 4, text: "kept", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { reader, notices } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("list passes through", () => {
  const { sut, reader } = makeSUT();

  const drafts = sut.list(EVERYTHING, 2);

  expect(drafts).toEqual([DRAFT]);
  expect(reader.messages).toEqual(["list all 2"]);
});

test("a failing list returns nothing and reports unavailable", () => {
  const { sut, notices } = makeSUT({ failing: true });

  const drafts = sut.list(EVERYTHING);

  expect(drafts).toEqual([]);
  expect(notices.messages).toEqual(["unreadable unavailable"]);
});

test("count passes through", () => {
  const { sut, reader } = makeSUT();

  const count = sut.count(EVERYTHING);

  expect(count).toBe(3);
  expect(reader.messages).toEqual(["count all"]);
});

test("a failing count returns zero and reports it", () => {
  const { sut, notices } = makeSUT({ failing: true });

  const count = sut.count(EVERYTHING);

  expect(count).toBe(0);
  expect(notices.messages).toEqual(["unreadable unavailable"]);
});

class DraftReaderStub implements DraftReader {
  readonly messages: string[] = [];

  constructor(private readonly failing: boolean) {}

  list(filter: ScopeFilter, limit?: number): Draft[] {
    this.messages.push(`list ${filter.kind} ${limit}`);
    if (this.failing) throw new Error("read failed");
    return [DRAFT];
  }

  count(filter: ScopeFilter): number {
    this.messages.push(`count ${filter.kind}`);
    if (this.failing) throw new Error("read failed");
    return 3;
  }
}

function makeSUT({ failing = false } = {}) {
  const reader = new DraftReaderStub(failing);
  const notices = new StashNoticesSpy();
  const sut = new GuardedDraftReader(reader, notices);
  trackForMemoryLeaks(sut, "GuardedDraftReader");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, reader, notices };
}
