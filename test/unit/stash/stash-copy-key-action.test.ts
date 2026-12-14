import { expect, test } from "bun:test";
import { StashCopyKeyAction } from "../../../src/stash/stash-copy-key-action.ts";
import { PromptSpy } from "../../helpers/prompt-spy.ts";
import { PromptStashSpy } from "../../helpers/prompt-stash-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { prompt, stash, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(stash.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("text in the prompt is stashed and the prompt is left as it is", async () => {
  const { sut, stash, prompt } = makeSUT({ prompt: "a thought" });

  await sut.run();

  expect(stash.messages).toEqual(["put"]);
  expect(prompt.messages).toEqual([]);
});

test("a blank prompt stashes nothing and says so", async () => {
  const { sut, stash, notices } = makeSUT({ prompt: " \n" });

  await sut.run();

  expect(stash.messages).toEqual([]);
  expect(notices.messages).toEqual(["nothingToStash"]);
});

function makeSUT({ prompt: current = "a thought" } = {}) {
  const prompt = new PromptSpy(current);
  const stash = new PromptStashSpy();
  const notices = new StashNoticesSpy();
  const sut = new StashCopyKeyAction(prompt, stash, notices);
  trackForMemoryLeaks(sut, "StashCopyKeyAction");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(stash, "PromptStashSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, prompt, stash, notices };
}
