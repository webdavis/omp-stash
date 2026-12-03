import { expect, test } from "bun:test";
import type { Admission } from "../../src/admission.ts";
import type { Origin } from "../../src/draft.ts";
import type { NewestOutcome } from "../../src/draft-restore.ts";
import type { Origins } from "../../src/origins.ts";
import { StashKeyAction } from "../../src/stash-key-action.ts";
import type { AddResult } from "../../src/store-result.ts";
import type { Verdict } from "../../src/verdict.ts";
import { DraftRestoreSpy } from "../helpers/draft-restore-spy.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const ORIGIN: Origin = { path: "/work/a", session: "s1" };
const ADMITTED: Verdict = { admitted: true };

test("constructing it does not message its collaborators", () => {
  const { prompt, writer, drafts, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(drafts.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("text in the prompt is stashed with its origin", async () => {
  const { sut, writer } = makeSUT({ prompt: "a thought" });

  await sut.run();

  expect(writer.drafts).toEqual([{ text: "a thought", origin: ORIGIN }]);
});

test("the prompt is emptied after the draft is stored", async () => {
  const { sut, journal } = makeSUT({ prompt: "a thought" });

  await sut.run();

  expect(journal).toEqual(["add a thought", 'replace ""']);
});

test("a blank prompt brings back the newest draft and stashes nothing", async () => {
  const { sut, drafts, writer, notices } = makeSUT({ prompt: " \n" });

  await sut.run();

  expect(drafts.messages).toEqual(["newestIntoBlankPrompt"]);
  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("a blank prompt with nothing stashed says so", async () => {
  const { sut, notices } = makeSUT({ prompt: "", restored: "nothing stashed" });

  await sut.run();

  expect(notices.messages).toEqual(["nothingStashed"]);
});

test("text typed while the origin was worked out is stashed too", async () => {
  const { sut, writer } = makeSUT({ prompt: ["a thought", "a thought and more"] });

  await sut.run();

  expect(writer.drafts).toEqual([{ text: "a thought and more", origin: ORIGIN }]);
});

test("a prompt holding a chip is refused, left alone and reported", async () => {
  const { sut, notices, writer, prompt } = makeSUT({ verdict: { admitted: false, reason: "chip" } });

  await sut.run();

  expect(notices.messages).toEqual(["refused chip"]);
  expect(writer.messages).toEqual([]);
  expect(prompt.messages).toEqual([]);
});

test("a prompt over the cap is refused, left alone and reported", async () => {
  const { sut, notices, writer, prompt } = makeSUT({ verdict: { admitted: false, reason: "too long" } });

  await sut.run();

  expect(notices.messages).toEqual(["refused too long"]);
  expect(writer.messages).toEqual([]);
  expect(prompt.messages).toEqual([]);
});

test("a failed write leaves the prompt alone and says why", async () => {
  const { sut, notices, prompt } = makeSUT({ added: { failed: "read-only" } });

  await sut.run();

  expect(notices.messages).toEqual(["failed read-only"]);
  expect(prompt.messages).toEqual([]);
});

class OriginsStub implements Origins {
  async now(): Promise<Origin> {
    return ORIGIN;
  }
}

class AdmissionStub implements Admission {
  constructor(private readonly verdict: Verdict) {}

  check(): Verdict {
    return this.verdict;
  }
}

function makeSUT({
  prompt: current = "a thought" as string | string[],
  verdict = ADMITTED,
  added = { stashed: 1 } as AddResult,
  restored = "restored" as NewestOutcome,
} = {}) {
  const journal: string[] = [];
  const prompt = new PromptSpy(current, journal);
  const origins = new OriginsStub();
  const admission = new AdmissionStub(verdict);
  const writer = new DraftWriterSpy(added, { removed: 1 }, journal);
  const drafts = new DraftRestoreSpy(restored);
  const notices = new StashNoticesSpy();
  const sut = new StashKeyAction(prompt, origins, admission, writer, drafts, notices);
  trackForMemoryLeaks(sut, "StashKeyAction");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(origins, "OriginsStub");
  trackForMemoryLeaks(admission, "AdmissionStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, writer, drafts, notices };
}
