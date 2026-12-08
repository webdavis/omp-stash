import { expect, test } from "bun:test";
import type { Draft } from "../../../src/draft/draft.ts";
import type { ChosenOutcome, NewestOutcome } from "../../../src/stash/draft-restore.ts";
import type { PutOutcome } from "../../../src/stash/prompt-stash.ts";
import { SwapKeyAction } from "../../../src/stash/swap-key-action.ts";
import { draft } from "../../helpers/drafts.ts";
import { DraftRestoreSpy } from "../../helpers/draft-restore-spy.ts";
import { PromptSpy } from "../../helpers/prompt-spy.ts";
import { PromptStashSpy } from "../../helpers/prompt-stash-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const PREVIOUS = draft(7, "one");

test("constructing it does not message its collaborators", () => {
  const { prompt, stash, drafts, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(stash.messages).toEqual([]);
  expect(drafts.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("the prompt goes in the stash and the draft that was newest takes its place", async () => {
  const { sut, journal, notices } = makeSUT({ prompt: "two" });

  await sut.run();

  expect(journal).toEqual(["newest", "put", 'replace ""', "append 7"]);
  expect(notices.messages).toEqual([]);
});

test("a prompt that is not stashed stays and no draft is restored", async () => {
  const { sut, journal } = makeSUT({ put: "refused" });

  await sut.run();

  expect(journal).toEqual(["newest", "put"]);
});

test("a restored draft that changed in the stash since it was read is reported", async () => {
  const { sut, notices } = makeSUT({ chosen: "changed in stash" });

  await sut.run();

  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("a swap that finds no draft still stashes and empties the prompt", async () => {
  const { sut, journal } = makeSUT({ stashed: [] });

  await sut.run();

  expect(journal).toEqual(["newest", "put", 'replace ""']);
});

test("a swap from a blank prompt restores the newest draft and stashes nothing", async () => {
  const { sut, journal, notices } = makeSUT({ prompt: " \n" });

  await sut.run();

  expect(journal).toEqual(["newestIntoBlankPrompt"]);
  expect(notices.messages).toEqual([]);
});

test("a swap from a blank prompt with nothing stashed says so", async () => {
  const { sut, notices } = makeSUT({ prompt: "", restored: "nothing stashed" });

  await sut.run();

  expect(notices.messages).toEqual(["nothingStashed"]);
});

function makeSUT({
  prompt: current = "two",
  put = "stashed" as PutOutcome,
  stashed = [PREVIOUS] as Draft[],
  chosen = "removed" as ChosenOutcome,
  restored = "restored" as NewestOutcome,
} = {}) {
  const journal: string[] = [];
  const prompt = new PromptSpy(current, journal);
  const stash = new PromptStashSpy(put, journal);
  const drafts = new DraftRestoreSpy(restored, journal, chosen, stashed[0]);
  const notices = new StashNoticesSpy();
  const sut = new SwapKeyAction(prompt, stash, drafts, notices);
  trackForMemoryLeaks(sut, "SwapKeyAction");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(stash, "PromptStashSpy");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, stash, drafts, notices };
}
