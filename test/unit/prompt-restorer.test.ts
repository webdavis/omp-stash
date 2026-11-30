import { expect, test } from "bun:test";
import { PromptRestorer } from "../../src/prompt-restorer.ts";
import type { Prompt } from "../../src/prompt.ts";
import type { PromptInsertion } from "../../src/prompt-insertion.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { prompt, insertion } = makeSUT();

  expect(prompt.messages).toEqual([]);
  expect(insertion.messages).toEqual([]);
});

test("restoring into a blank prompt replaces it", () => {
  const { sut, prompt } = makeSUT({ prompt: "" });

  sut.intoBlankPrompt("draft");

  expect(prompt.messages).toEqual([{ replace: "draft" }]);
});

test("insert goes in at the cursor", () => {
  const { sut, insertion } = makeSUT({ prompt: "typed" });

  sut.insert("draft");

  expect(insertion.messages).toEqual([{ insertAtCursor: "draft" }]);
});

test("prepend puts the draft before the text with one newline", () => {
  const { sut, prompt } = makeSUT({ prompt: "typed" });

  sut.prepend("draft");

  expect(prompt.messages).toEqual([{ replace: "draft\ntyped" }]);
});

test("append puts the draft after the text with one newline", () => {
  const { sut, prompt } = makeSUT({ prompt: "typed" });

  sut.append("draft");

  expect(prompt.messages).toEqual([{ replace: "typed\ndraft" }]);
});

test("prepend onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.prepend("draft");

  expect(prompt.messages).toEqual([{ replace: "draft" }]);
});

test("append onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.append("draft");

  expect(prompt.messages).toEqual([{ replace: "draft" }]);
});

class PromptSpy implements Prompt {
  readonly messages: { replace: string }[] = [];

  constructor(private readonly current: string) {}

  text(): string {
    return this.current;
  }

  replace(text: string): void {
    this.messages.push({ replace: text });
  }
}

class PromptInsertionSpy implements PromptInsertion {
  readonly messages: { insertAtCursor: string }[] = [];

  insertAtCursor(text: string): void {
    this.messages.push({ insertAtCursor: text });
  }
}

function makeSUT({ prompt: current = "" }: { prompt?: string } = {}) {
  const prompt = new PromptSpy(current);
  const insertion = new PromptInsertionSpy();
  const sut = new PromptRestorer(prompt, insertion);
  trackForMemoryLeaks(sut, "PromptRestorer");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(insertion, "PromptInsertionSpy");
  return { sut, prompt, insertion };
}
