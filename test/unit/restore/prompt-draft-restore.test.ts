import { expect, test } from "bun:test";
import type { Draft } from "../../../src/draft/draft.ts";
import { PromptDraftRestore } from "../../../src/restore/prompt-draft-restore.ts";
import type { ScopeFilter } from "../../../src/draft/scope.ts";
import type { RemoveResult } from "../../../src/draft/store-result.ts";
import { CurrentScopeStub } from "../../helpers/current-scope-stub.ts";
import { DraftReaderSpy } from "../../helpers/draft-reader-spy.ts";
import { DraftWriterSpy } from "../../helpers/draft-writer-spy.ts";
import { PromptInsertionSpy } from "../../helpers/prompt-insertion-spy.ts";
import { PromptSpy } from "../../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const NEWEST: Draft = { id: 9, text: "older thought", origin: {} };
const SELECTED: Draft = { id: 9, text: "fix the retry loop", origin: {} };
const ALSO_SELECTED: Draft = { id: 4, text: "write the readme", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { prompt, insertion, reader, writer, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(insertion.messages).toEqual([]);
  expect(reader.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("newest reads the newest draft in scope and changes nothing", async () => {
  const { sut, reader, prompt, writer } = makeSUT();

  const newest = await sut.newest();

  expect(newest).toEqual(NEWEST);
  expect(reader.messages).toEqual(["list path 1"]);
  expect(reader.filters).toEqual([IN_SCOPE]);
  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("newest is nothing when the scope holds no draft", async () => {
  const { sut } = makeSUT({ drafts: [] });

  expect(await sut.newest()).toBeUndefined();
});

test("the newest draft in scope goes into the blank prompt and leaves the stack", async () => {
  const { sut, reader, prompt, writer, notices } = makeSUT({ prompt: " \n" });

  const answer = await sut.newestIntoBlankPrompt();

  expect(answer).toBe("restored");
  expect(reader.messages).toEqual(["list path 1"]);
  expect(reader.filters).toEqual([IN_SCOPE]);
  expect(prompt.messages).toEqual([{ replace: "older thought" }]);
  expect(writer.messages).toEqual(["remove 9"]);
  expect(notices.messages).toEqual([]);
});

test("the newest draft is removed only as the text put in the prompt", async () => {
  const { sut, writer } = makeSUT();

  await sut.newestIntoBlankPrompt();

  expect(writer.removals).toEqual([[NEWEST]]);
});

test("the prompt is set before the row is removed", async () => {
  const { sut, journal } = makeSUT();

  await sut.newestIntoBlankPrompt();

  expect(journal).toEqual(['replace "older thought"', "remove 9"]);
});

test("nothing stashed changes nothing", async () => {
  const { sut, prompt, writer } = makeSUT({ drafts: [] });

  const answer = await sut.newestIntoBlankPrompt();

  expect(answer).toBe("nothing stashed");
  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("text typed while the scope was worked out is not overwritten", async () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed meanwhile" });

  const answer = await sut.newestIntoBlankPrompt();

  expect(answer).toBe("prompt taken");
  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a failed remove leaves the draft in the prompt and is reported", async () => {
  const { sut, prompt, notices } = makeSUT({ removed: { failed: "locked" } });

  await sut.newestIntoBlankPrompt();

  expect(prompt.messages).toEqual([{ replace: "older thought" }]);
  expect(notices.messages).toEqual(["notRemoved locked"]);
});

test("a restored newest draft that changed or was removed in the stash is told", async () => {
  const { sut, prompt, notices } = makeSUT({ removed: { removed: 0 } });

  const answer = await sut.newestIntoBlankPrompt();

  expect(answer).toBe("restored");
  expect(prompt.messages).toEqual([{ replace: "older thought" }]);
  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("a chosen draft inserted goes in at the cursor and its row is removed at once", () => {
  const { sut, insertion, writer, notices } = makeSUT({ prompt: "typed" });

  sut.chosen([SELECTED], "insert");

  expect(insertion.messages).toEqual([{ insertAtCursor: "fix the retry loop" }]);
  expect(writer.messages).toEqual(["remove 9"]);
  expect(notices.messages).toEqual([]);
});

test("a chosen draft is removed only as the text that was chosen", () => {
  const { sut, writer } = makeSUT();

  sut.chosen([SELECTED], "insert");

  expect(writer.removals).toEqual([[SELECTED]]);
});

test("a chosen draft prepended goes before the text with one newline and its row is removed", () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed" });

  sut.chosen([SELECTED], "prepend");

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop\ntyped" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("a chosen draft appended goes after the text with one newline and its row is removed", () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed" });

  sut.chosen([SELECTED], "append");

  expect(prompt.messages).toEqual([{ replace: "typed\nfix the retry loop" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("a chosen draft prepended onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.chosen([SELECTED], "prepend");

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop" }]);
});

test("a chosen draft appended onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.chosen([SELECTED], "append");

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop" }]);
});

test("a chosen draft that could not be removed is reported", () => {
  const { sut, notices } = makeSUT({ removed: { failed: "locked" } });

  const outcome = sut.chosen([SELECTED], "insert");

  expect(outcome).toBe("failed");
  expect(notices.messages).toEqual(["notRemoved locked"]);
});

test("a chosen draft that changed or was removed in the stash is answered, not told", () => {
  const { sut, notices } = makeSUT({ removed: { removed: 0 } });

  const outcome = sut.chosen([SELECTED], "insert");

  expect(outcome).toBe("changed in stash");
  expect(notices.messages).toEqual([]);
});

test("several chosen drafts go in as one text with a blank line between, and all their rows are removed at once", () => {
  const { sut, insertion, writer } = makeSUT({ removed: { removed: 2 } });

  const outcome = sut.chosen([SELECTED, ALSO_SELECTED], "insert");

  expect(insertion.messages).toEqual([{ insertAtCursor: "fix the retry loop\n\nwrite the readme" }]);
  expect(writer.removals).toEqual([[SELECTED, ALSO_SELECTED]]);
  expect(outcome).toBe("removed");
});

test("several chosen drafts of which one changed in the stash are answered as changed", () => {
  const { sut } = makeSUT({ removed: { removed: 1 } });

  const outcome = sut.chosen([SELECTED, ALSO_SELECTED], "insert");

  expect(outcome).toBe("changed in stash");
});

test("copied drafts go in as one text with a blank line between, and stay in the stash", () => {
  const { sut, prompt, writer, notices } = makeSUT({ prompt: "typed" });

  sut.copied([SELECTED, ALSO_SELECTED], "append");

  expect(prompt.messages).toEqual([{ replace: "typed\nfix the retry loop\n\nwrite the readme" }]);
  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

function makeSUT({
  prompt: current = "",
  drafts = [NEWEST] as Draft[],
  removed = { removed: 1 } as RemoveResult,
} = {}) {
  const journal: string[] = [];
  const scope = new CurrentScopeStub(IN_SCOPE);
  const prompt = new PromptSpy(current, journal);
  const insertion = new PromptInsertionSpy();
  const reader = new DraftReaderSpy(drafts);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed, journal);
  const notices = new StashNoticesSpy();
  const sut = new PromptDraftRestore(scope, prompt, insertion, reader, writer, notices);
  trackForMemoryLeaks(sut, "PromptDraftRestore");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(insertion, "PromptInsertionSpy");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, insertion, reader, writer, notices };
}
