import { expect, test } from "bun:test";
import type { Draft } from "../../src/draft.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import { ScopedNewestRestore } from "../../src/scoped-newest-restore.ts";
import type { RemoveResult } from "../../src/store-result.ts";
import { CurrentScopeStub } from "../helpers/current-scope-stub.ts";
import { DraftReaderStub } from "../helpers/draft-reader-stub.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const NEWEST: Draft = { id: 9, text: "older thought", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { prompt, reader, writer, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(reader.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("the newest draft in scope goes into the blank prompt and leaves the stack", async () => {
  const { sut, reader, prompt, writer } = makeSUT({ prompt: " \n" });

  const answer = await sut.intoBlankPrompt();

  expect(answer).toBe("restored");
  expect(reader.messages).toEqual(["list path 1"]);
  expect(reader.filters).toEqual([IN_SCOPE]);
  expect(prompt.messages).toEqual([{ replace: "older thought" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("the prompt is set before the row is removed", async () => {
  const { sut, journal } = makeSUT();

  await sut.intoBlankPrompt();

  expect(journal).toEqual(['replace "older thought"', "remove 9"]);
});

test("nothing stashed changes nothing", async () => {
  const { sut, prompt, writer } = makeSUT({ drafts: [] });

  const answer = await sut.intoBlankPrompt();

  expect(answer).toBe("nothing stashed");
  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("text typed while the scope was worked out is not overwritten", async () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed meanwhile" });

  const answer = await sut.intoBlankPrompt();

  expect(answer).toBe("prompt taken");
  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a failed remove leaves the draft in the prompt and is reported", async () => {
  const { sut, prompt, notices } = makeSUT({ removed: { failed: "locked" } });

  await sut.intoBlankPrompt();

  expect(prompt.messages).toEqual([{ replace: "older thought" }]);
  expect(notices.messages).toEqual(["notRemoved locked"]);
});

function makeSUT({
  prompt: current = "",
  drafts = [NEWEST] as Draft[],
  removed = { removed: 1 } as RemoveResult,
} = {}) {
  const journal: string[] = [];
  const scope = new CurrentScopeStub(IN_SCOPE);
  const prompt = new PromptSpy(current, journal);
  const reader = new DraftReaderStub(drafts);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed, journal);
  const notices = new StashNoticesSpy();
  const sut = new ScopedNewestRestore(scope, prompt, reader, writer, notices);
  trackForMemoryLeaks(sut, "ScopedNewestRestore");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, reader, writer, notices };
}
