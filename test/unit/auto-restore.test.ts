import { expect, test } from "bun:test";
import type { AcceptedMessage } from "../../src/accepted-message.ts";
import { AutoRestore } from "../../src/auto-restore.ts";
import { NewestRestoreStub } from "../helpers/newest-restore-stub.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { SwitchStub } from "../helpers/switch-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const FROM_USER: AcceptedMessage = { role: "user", fromAgent: false, mainAgent: true };

test("constructing it does not message its collaborators", () => {
  const { prompt, newest } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(newest.asked).toBe(0);
});

test("on, the newest draft returns after an accepted prompt", async () => {
  const { sut, newest } = makeSUT({ on: true });

  await sut.afterMessage(FROM_USER);

  expect(newest.asked).toBe(1);
});

test("off, nothing returns after an accepted prompt", async () => {
  const { sut, newest } = makeSUT({ on: false });

  await sut.afterMessage(FROM_USER);

  expect(newest.asked).toBe(0);
});

test("it returns only into a blank prompt", async () => {
  const { sut, newest } = makeSUT({ prompt: "typed" });

  await sut.afterMessage(FROM_USER);

  expect(newest.asked).toBe(0);
});

test("a message from the agent does not count", async () => {
  const { sut, newest } = makeSUT();

  await sut.afterMessage({ ...FROM_USER, fromAgent: true });

  expect(newest.asked).toBe(0);
});

test("a message that is not from the user does not count", async () => {
  const { sut, newest } = makeSUT();

  await sut.afterMessage({ ...FROM_USER, role: "assistant" });

  expect(newest.asked).toBe(0);
});

test("a subagent's message does not count", async () => {
  const { sut, newest } = makeSUT();

  await sut.afterMessage({ ...FROM_USER, mainAgent: false });

  expect(newest.asked).toBe(0);
});

test("no screen does nothing", async () => {
  const { sut, newest } = makeSUT({ interactiveMain: false });

  await sut.afterMessage(FROM_USER);

  expect(newest.asked).toBe(0);
});

function makeSUT({ on = true, prompt: current = "", interactiveMain = true } = {}) {
  const autoRestore = new SwitchStub(on);
  const prompt = new PromptSpy(current);
  const newest = new NewestRestoreStub("restored");
  const kind = new SessionKindStub(interactiveMain);
  const sut = new AutoRestore(autoRestore, prompt, newest, kind);
  trackForMemoryLeaks(sut, "AutoRestore");
  trackForMemoryLeaks(autoRestore, "SwitchStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(newest, "NewestRestoreStub");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, prompt, newest };
}
