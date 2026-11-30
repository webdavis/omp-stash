import { expect, test } from "bun:test";
import type { NewDraft } from "../../src/draft.ts";
import type { DraftWriter } from "../../src/draft-writer.ts";
import { NotifyingDraftWriter } from "../../src/notifying-draft-writer.ts";
import type { StoreObserver } from "../../src/store-observer.ts";
import type { AddResult, RemoveResult } from "../../src/store-result.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const DRAFT: NewDraft = { text: "a thought", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { writer, observer } = makeSUT();

  expect(writer.messages).toEqual([]);
  expect(observer.messages).toEqual([]);
});

test("a successful add tells the observer", () => {
  const { sut, observer } = makeSUT();

  const result = sut.add(DRAFT);

  expect(result).toEqual({ stashed: 7 });
  expect(observer.messages).toEqual(["changed"]);
});

test("a failed add does not tell the observer", () => {
  const { sut, observer } = makeSUT({ failing: true });

  const result = sut.add(DRAFT);

  expect(result).toEqual({ failed: "locked" });
  expect(observer.messages).toEqual([]);
});

test("a successful remove tells the observer", () => {
  const { sut, observer } = makeSUT();

  const result = sut.remove([3]);

  expect(result).toEqual({ removed: 1 });
  expect(observer.messages).toEqual(["changed"]);
});

test("a failed remove does not tell the observer", () => {
  const { sut, observer } = makeSUT({ failing: true });

  const result = sut.remove([3]);

  expect(result).toEqual({ failed: "locked" });
  expect(observer.messages).toEqual([]);
});

class DraftWriterSpy implements DraftWriter {
  readonly messages: string[] = [];

  constructor(
    private readonly added: AddResult,
    private readonly removed: RemoveResult,
  ) {}

  add(draft: NewDraft): AddResult {
    this.messages.push(`add ${draft.text}`);
    return this.added;
  }

  remove(ids: number[]): RemoveResult {
    this.messages.push(`remove ${ids.join(",")}`);
    return this.removed;
  }
}

class StoreObserverSpy implements StoreObserver {
  readonly messages: string[] = [];

  changed(): void {
    this.messages.push("changed");
  }
}

function makeSUT({ failing = false }: { failing?: boolean } = {}) {
  const writer = new DraftWriterSpy(
    failing ? { failed: "locked" } : { stashed: 7 },
    failing ? { failed: "locked" } : { removed: 1 },
  );
  const observer = new StoreObserverSpy();
  const sut = new NotifyingDraftWriter(writer, observer);
  trackForMemoryLeaks(sut, "NotifyingDraftWriter");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(observer, "StoreObserverSpy");
  return { sut, writer, observer };
}
