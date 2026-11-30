import { expect, test } from "bun:test";
import type { ChangeMarker } from "../../src/change-marker.ts";
import type { Draft } from "../../src/draft.ts";
import type { DraftReader } from "../../src/draft-reader.ts";
import { GuardedDraftReader } from "../../src/guarded-draft-reader.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import type { StashNotices } from "../../src/stash-notices.ts";
import type { StoreFailure } from "../../src/store-result.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const DRAFT: Draft = { id: 4, text: "kept", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { reader, marker, notices } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(marker.messages).toEqual([]);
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
  expect(notices.messages).toEqual(["failed unavailable"]);
});

test("a failing count returns zero and reports it", () => {
  const { sut, notices } = makeSUT({ failing: true });

  const count = sut.count(EVERYTHING);

  expect(count).toBe(0);
  expect(notices.messages).toEqual(["failed unavailable"]);
});

test("a failing marker returns the last one", () => {
  const { sut } = makeSUT({ markers: [5] });
  sut.changeMarker();

  const marker = sut.changeMarker();

  expect(marker).toBe(5);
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

class ChangeMarkerStub implements ChangeMarker {
  readonly messages: string[] = [];
  private asked = 0;

  constructor(private readonly outcomes: (number | Error)[]) {}

  changeMarker(): number {
    this.messages.push("changeMarker");
    const outcome = this.outcomes[this.asked++] ?? new Error("marker failed");
    if (outcome instanceof Error) throw outcome;
    return outcome;
  }
}

class StashNoticesSpy implements StashNotices {
  readonly messages: string[] = [];

  nothingStashed(): void {
    this.messages.push("nothingStashed");
  }

  refused(reason: "chip" | "too long"): void {
    this.messages.push(`refused ${reason}`);
  }

  failed(reason: StoreFailure): void {
    this.messages.push(`failed ${reason}`);
  }

  notRemoved(reason: StoreFailure): void {
    this.messages.push(`notRemoved ${reason}`);
  }
}

function makeSUT({ failing = false, markers = [] as (number | Error)[] } = {}) {
  const reader = new DraftReaderStub(failing);
  const marker = new ChangeMarkerStub(markers);
  const notices = new StashNoticesSpy();
  const sut = new GuardedDraftReader(reader, marker, notices);
  trackForMemoryLeaks(sut, "GuardedDraftReader");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(marker, "ChangeMarkerStub");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, reader, marker, notices };
}
