import { expect, test } from "bun:test";
import type { Origin } from "../../../src/draft/draft.ts";
import { AdmittedPromptStash } from "../../../src/stash/admitted-prompt-stash.ts";
import type { AddResult } from "../../../src/draft/store-result.ts";
import type { Verdict } from "../../../src/draft/verdict.ts";
import { AdmissionStub } from "../../helpers/admission-stub.ts";
import { DraftWriterSpy } from "../../helpers/draft-writer-spy.ts";
import { OriginsStub } from "../../helpers/origins-stub.ts";
import { PromptSpy } from "../../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const ORIGIN: Origin = { path: "/work/a", session: "s1" };
const ADMITTED: Verdict = { admitted: true };

test("constructing it does not message its collaborators", () => {
  const { prompt, writer, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("text in the prompt is stashed with its origin", async () => {
  const { sut, writer } = makeSUT({ prompt: "a thought" });

  const outcome = await sut.put();

  expect(outcome).toBe("stashed");
  expect(writer.drafts).toEqual([{ text: "a thought", origin: ORIGIN }]);
});

test("the prompt is left as it is", async () => {
  const { sut, prompt } = makeSUT();

  await sut.put();

  expect(prompt.messages).toEqual([]);
});

test("text typed while the origin was worked out is stashed too", async () => {
  const { sut, writer } = makeSUT({ prompt: "a thought", typedWhileAsked: "a thought and more" });

  await sut.put();

  expect(writer.drafts).toEqual([{ text: "a thought and more", origin: ORIGIN }]);
});

test("a prompt holding a chip is refused and reported", async () => {
  const { sut, notices, writer } = makeSUT({ verdict: { admitted: false, reason: "chip" } });

  const outcome = await sut.put();

  expect(outcome).toBe("refused");
  expect(notices.messages).toEqual(["refused chip"]);
  expect(writer.messages).toEqual([]);
});

test("a prompt over the cap is refused and reported", async () => {
  const { sut, notices, writer } = makeSUT({ verdict: { admitted: false, reason: "too long" } });

  const outcome = await sut.put();

  expect(outcome).toBe("refused");
  expect(notices.messages).toEqual(["refused too long"]);
  expect(writer.messages).toEqual([]);
});

test("a failed write says why", async () => {
  const { sut, notices } = makeSUT({ added: { failed: "read-only" } });

  const outcome = await sut.put();

  expect(outcome).toBe("failed");
  expect(notices.messages).toEqual(["failed read-only"]);
});

function makeSUT({
  prompt: current = "a thought",
  typedWhileAsked = undefined as string | undefined,
  verdict = ADMITTED,
  added = { stashed: 1 } as AddResult,
} = {}) {
  const prompt = new PromptSpy(current);
  const origins = new OriginsStub(ORIGIN, () => typedWhileAsked !== undefined && prompt.type(typedWhileAsked));
  const admission = new AdmissionStub(verdict);
  const writer = new DraftWriterSpy(added, { removed: 1 });
  const notices = new StashNoticesSpy();
  const sut = new AdmittedPromptStash(prompt, origins, admission, writer, notices);
  trackForMemoryLeaks(sut, "AdmittedPromptStash");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(origins, "OriginsStub");
  trackForMemoryLeaks(admission, "AdmissionStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, prompt, writer, notices };
}
