import { expect, test } from "bun:test";
import type { NewestOutcome } from "../../../src/stash/draft-restore.ts";
import type { PutOutcome } from "../../../src/stash/prompt-stash.ts";
import { StashKeyAction } from "../../../src/stash/stash-key-action.ts";
import { DraftRestoreSpy } from "../../helpers/draft-restore-spy.ts";
import { PromptSpy } from "../../helpers/prompt-spy.ts";
import { PromptStashSpy } from "../../helpers/prompt-stash-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { prompt, stash, drafts, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(stash.messages).toEqual([]);
  expect(drafts.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("the prompt is emptied after it is stashed", async () => {
  const { sut, journal } = makeSUT({ prompt: "a thought" });

  await sut.run();

  expect(journal).toEqual(["put", 'replace ""']);
});

test.each<PutOutcome>(["refused", "failed"])("a prompt that is %s is left alone", async (outcome) => {
  const { sut, prompt } = makeSUT({ put: outcome });

  await sut.run();

  expect(prompt.messages).toEqual([]);
});

test("a blank prompt brings back the newest draft and stashes nothing", async () => {
  const { sut, drafts, stash, notices } = makeSUT({ prompt: " \n" });

  await sut.run();

  expect(drafts.messages).toEqual(["newestIntoBlankPrompt"]);
  expect(stash.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("a blank prompt with nothing stashed says so", async () => {
  const { sut, notices } = makeSUT({ prompt: "", restored: "nothing stashed" });

  await sut.run();

  expect(notices.messages).toEqual(["nothingStashed"]);
});

function makeSUT({
  prompt: current = "a thought",
  put = "stashed" as PutOutcome,
  restored = "restored" as NewestOutcome,
} = {}) {
  const journal: string[] = [];
  const prompt = new PromptSpy(current, journal);
  const stash = new PromptStashSpy(put, journal);
  const drafts = new DraftRestoreSpy(restored);
  const notices = new StashNoticesSpy();
  const sut = new StashKeyAction(prompt, stash, drafts, notices);
  trackForMemoryLeaks(sut, "StashKeyAction");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(stash, "PromptStashSpy");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, stash, drafts, notices };
}
