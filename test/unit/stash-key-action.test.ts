import { expect, test } from "bun:test";
import type { Admission } from "../../src/admission.ts";
import type { CurrentScope } from "../../src/current-scope.ts";
import type { Draft, Origin } from "../../src/draft.ts";
import type { DraftReader } from "../../src/draft-reader.ts";
import type { Origins } from "../../src/origins.ts";
import type { Restorer } from "../../src/restorer.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import { StashKeyAction } from "../../src/stash-key-action.ts";
import type { AddResult, RemoveResult } from "../../src/store-result.ts";
import type { Verdict } from "../../src/verdict.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const ORIGIN: Origin = { path: "/work/a", session: "s1" };
const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const NEWEST: Draft = { id: 9, text: "older thought", origin: {} };
const ADMITTED: Verdict = { admitted: true };

test("constructing it does not message its collaborators", () => {
  const { prompt, reader, writer, restorer, notices } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(reader.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(restorer.messages).toEqual([]);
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

test("a blank prompt restores the newest draft in scope", async () => {
  const { sut, reader, restorer, writer } = makeSUT({ prompt: " \n", drafts: [NEWEST] });

  await sut.run();

  expect(reader.messages).toEqual(["list path 1"]);
  expect(restorer.messages).toEqual(["intoBlankPrompt older thought"]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("restoring sets the prompt before it removes the row", async () => {
  const { sut, journal } = makeSUT({ prompt: "", drafts: [NEWEST] });

  await sut.run();

  expect(journal).toEqual(["intoBlankPrompt older thought", "remove 9"]);
});

test("restoring takes only a draft of the current scope", async () => {
  const { sut, reader } = makeSUT({ prompt: "", drafts: [NEWEST] });

  await sut.run();

  expect(reader.filters).toEqual([IN_SCOPE]);
});

test("restoring with nothing stashed says so and changes nothing", async () => {
  const { sut, notices, restorer, writer } = makeSUT({ prompt: "", drafts: [] });

  await sut.run();

  expect(notices.messages).toEqual(["nothingStashed"]);
  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("text typed while the scope was worked out is not overwritten", async () => {
  const { sut, restorer, writer } = makeSUT({ prompt: ["", "typed meanwhile"], drafts: [NEWEST] });

  await sut.run();

  expect(restorer.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("a failed remove leaves the draft in the prompt and says so", async () => {
  const { sut, notices, restorer } = makeSUT({ prompt: "", drafts: [NEWEST], removed: { failed: "locked" } });

  await sut.run();

  expect(restorer.messages).toEqual(["intoBlankPrompt older thought"]);
  expect(notices.messages).toEqual(["notRemoved locked"]);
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

class CurrentScopeStub implements CurrentScope {
  async filter(): Promise<ScopeFilter> {
    return IN_SCOPE;
  }
}

class DraftReaderStub implements DraftReader {
  readonly messages: string[] = [];
  readonly filters: ScopeFilter[] = [];

  constructor(private readonly drafts: Draft[]) {}

  list(filter: ScopeFilter, limit?: number): Draft[] {
    this.messages.push(`list ${filter.kind} ${limit}`);
    this.filters.push(filter);
    return this.drafts;
  }

  count(): number {
    throw new Error("the count was asked");
  }
}

class RestorerSpy implements Restorer {
  readonly messages: string[] = [];

  constructor(private readonly journal: string[]) {}

  intoBlankPrompt(text: string): void {
    this.messages.push(`intoBlankPrompt ${text}`);
    this.journal.push(`intoBlankPrompt ${text}`);
  }

  insert(): void {
    throw new Error("insert was asked");
  }

  prepend(): void {
    throw new Error("prepend was asked");
  }

  append(): void {
    throw new Error("append was asked");
  }
}

function makeSUT({
  prompt: current = "a thought" as string | string[],
  verdict = ADMITTED,
  added = { stashed: 1 } as AddResult,
  removed = { removed: 1 } as RemoveResult,
  drafts = [] as Draft[],
} = {}) {
  const journal: string[] = [];
  const prompt = new PromptSpy(current, journal);
  const origins = new OriginsStub();
  const admission = new AdmissionStub(verdict);
  const reader = new DraftReaderStub(drafts);
  const writer = new DraftWriterSpy(added, removed, journal);
  const scope = new CurrentScopeStub();
  const restorer = new RestorerSpy(journal);
  const notices = new StashNoticesSpy();
  const sut = new StashKeyAction(prompt, origins, admission, reader, writer, scope, restorer, notices);
  trackForMemoryLeaks(sut, "StashKeyAction");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(origins, "OriginsStub");
  trackForMemoryLeaks(admission, "AdmissionStub");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(restorer, "RestorerSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, prompt, reader, writer, restorer, notices };
}
