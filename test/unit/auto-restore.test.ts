import { expect, test } from "bun:test";
import type { AcceptedMessage } from "../../src/accepted-message.ts";
import { AutoRestore } from "../../src/auto-restore.ts";
import { DraftRestoreSpy } from "../helpers/draft-restore-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { SwitchStub } from "../helpers/switch-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const FROM_USER: AcceptedMessage = { role: "user", fromAgent: false };

test("constructing it does not message its collaborators", () => {
  const { prompt, drafts } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(drafts.messages).toEqual([]);
});

test("on, the newest draft returns after an accepted prompt", async () => {
  const { sut, drafts } = makeSUT({ on: true });

  await sut.afterMessage(FROM_USER);

  expect(drafts.messages).toEqual(["newestIntoBlankPrompt"]);
});

test("off, nothing returns after an accepted prompt", async () => {
  const { sut, drafts } = makeSUT({ on: false });

  await sut.afterMessage(FROM_USER);

  expect(drafts.messages).toEqual([]);
});

test("it returns only into a blank prompt", async () => {
  const { sut, drafts } = makeSUT({ prompt: "typed" });

  await sut.afterMessage(FROM_USER);

  expect(drafts.messages).toEqual([]);
});

test("a message from the agent does not count", async () => {
  const { sut, drafts } = makeSUT();

  await sut.afterMessage({ ...FROM_USER, fromAgent: true });

  expect(drafts.messages).toEqual([]);
});

test("a message that is not from the user does not count", async () => {
  const { sut, drafts } = makeSUT();

  await sut.afterMessage({ ...FROM_USER, role: "assistant" });

  expect(drafts.messages).toEqual([]);
});

test("no screen or a subagent does nothing", async () => {
  const { sut, drafts } = makeSUT({ interactiveMain: false });

  await sut.afterMessage(FROM_USER);

  expect(drafts.messages).toEqual([]);
});

function makeSUT({ on = true, prompt: current = "", interactiveMain = true } = {}) {
  const autoRestore = new SwitchStub(on);
  const prompt = new PromptSpy(current);
  const drafts = new DraftRestoreSpy();
  const kind = new SessionKindStub(interactiveMain);
  const sut = new AutoRestore(autoRestore, prompt, drafts, kind);
  trackForMemoryLeaks(sut, "AutoRestore");
  trackForMemoryLeaks(autoRestore, "SwitchStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, prompt, drafts };
}
