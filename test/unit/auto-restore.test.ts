import { expect, test } from "bun:test";
import type { AcceptedMessage } from "../../src/accepted-message.ts";
import { AutoRestore } from "../../src/auto-restore.ts";
import type { Draft } from "../../src/draft.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import type { RemoveResult } from "../../src/store-result.ts";
import { CurrentScopeStub } from "../helpers/current-scope-stub.ts";
import { DraftReaderStub } from "../helpers/draft-reader-stub.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { RestorerSpy } from "../helpers/restorer-spy.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { SwitchStub } from "../helpers/switch-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const NEWEST: Draft = { id: 9, text: "older thought", origin: {} };
const FROM_USER: AcceptedMessage = { role: "user", fromAgent: false, mainAgent: true };

test("constructing it does not message its collaborators", () => {
  const { prompt, restorer, reader, writer } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(restorer.messages).toEqual([]);
  expect(reader.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("on, the newest draft in scope returns after an accepted prompt", async () => {
  const { sut, restorer, reader, writer } = makeSUT({ on: true });

  await sut.afterMessage(FROM_USER);

  expect(reader.filters).toEqual([IN_SCOPE]);
  expect(restorer.messages).toEqual(["intoBlankPrompt older thought"]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("off, nothing returns after an accepted prompt", async () => {
  const { sut, restorer, writer } = makeSUT({ on: false });

  await sut.afterMessage(FROM_USER);

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("it returns only into a blank prompt", async () => {
  const { sut, restorer, writer } = makeSUT({ prompt: "typed" });

  await sut.afterMessage(FROM_USER);

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a message from the agent does not count", async () => {
  const { sut, restorer, writer } = makeSUT({});

  await sut.afterMessage({ ...FROM_USER, fromAgent: true });

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a message that is not from the user does not count", async () => {
  const { sut, restorer, writer } = makeSUT({});

  await sut.afterMessage({ ...FROM_USER, role: "assistant" });

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a subagent's message does not count", async () => {
  const { sut, restorer, writer } = makeSUT({});

  await sut.afterMessage({ ...FROM_USER, mainAgent: false });

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("no screen does nothing", async () => {
  const { sut, restorer, writer } = makeSUT({ interactiveMain: false });

  await sut.afterMessage(FROM_USER);

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("nothing stashed does nothing", async () => {
  const { sut, restorer, writer } = makeSUT({ drafts: [] });

  await sut.afterMessage(FROM_USER);

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("text typed while the scope was worked out is not overwritten", async () => {
  const { sut, restorer, writer } = makeSUT({ prompt: ["", "typed meanwhile"] });

  await sut.afterMessage(FROM_USER);

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a draft that could not be removed after returning is reported", async () => {
  const { sut, notices } = makeSUT({ removed: { failed: "locked" } });

  await sut.afterMessage(FROM_USER);

  expect(notices.messages).toEqual(["notRemoved locked"]);
});

function makeSUT({
  on = true,
  prompt: current = "" as string | string[],
  drafts = [NEWEST] as Draft[],
  interactiveMain = true,
  removed = { removed: 1 } as RemoveResult,
} = {}) {
  const autoRestore = new SwitchStub(on);
  const prompt = new PromptSpy(current);
  const restorer = new RestorerSpy();
  const reader = new DraftReaderStub(drafts);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed);
  const scope = new CurrentScopeStub(IN_SCOPE);
  const kind = new SessionKindStub(interactiveMain);
  const notices = new StashNoticesSpy();
  const sut = new AutoRestore(autoRestore, prompt, restorer, reader, writer, scope, kind, notices);
  trackForMemoryLeaks(sut, "AutoRestore");
  trackForMemoryLeaks(autoRestore, "SwitchStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(restorer, "RestorerSpy");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(kind, "SessionKindStub");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, prompt, restorer, reader, writer, notices };
}
