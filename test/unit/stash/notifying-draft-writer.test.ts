import { expect, test } from "bun:test";
import type { NewDraft } from "../../../src/draft/draft.ts";
import { NotifyingDraftWriter } from "../../../src/stash/notifying-draft-writer.ts";
import { DraftWriterSpy } from "../../helpers/draft-writer-spy.ts";
import { draft } from "../../helpers/drafts.ts";
import { StoreObserverSpy } from "../../helpers/store-observer-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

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

  const result = sut.remove([draft(3, "a thought")]);

  expect(result).toEqual({ removed: 1 });
  expect(observer.messages).toEqual(["changed"]);
});

test("a failed remove does not tell the observer", () => {
  const { sut, observer } = makeSUT({ failing: true });

  const result = sut.remove([draft(3, "a thought")]);

  expect(result).toEqual({ failed: "locked" });
  expect(observer.messages).toEqual([]);
});

test("a successful update tells the observer", () => {
  const { sut, observer } = makeSUT();

  const result = sut.update(draft(3, "a thought"), "a better thought");

  expect(result).toEqual({ updated: 1 });
  expect(observer.messages).toEqual(["changed"]);
});

test("a failed update does not tell the observer", () => {
  const { sut, observer } = makeSUT({ failing: true });

  const result = sut.update(draft(3, "a thought"), "a better thought");

  expect(result).toEqual({ failed: "locked" });
  expect(observer.messages).toEqual([]);
});

function makeSUT({ failing = false }: { failing?: boolean } = {}) {
  const writer = new DraftWriterSpy(
    failing ? { failed: "locked" } : { stashed: 7 },
    failing ? { failed: "locked" } : { removed: 1 },
    [],
    failing ? { failed: "locked" } : { updated: 1 },
  );
  const observer = new StoreObserverSpy();
  const sut = new NotifyingDraftWriter(writer, observer);
  trackForMemoryLeaks(sut, "NotifyingDraftWriter");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(observer, "StoreObserverSpy");
  return { sut, writer, observer };
}
