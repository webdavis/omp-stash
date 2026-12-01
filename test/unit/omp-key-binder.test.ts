import { expect, test } from "bun:test";
import type { KeyAction } from "../../src/key-action.ts";
import { OmpKeyBinder } from "../../src/omp-key-binder.ts";
import { KeyActionSpy } from "../helpers/key-action-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type FakeContext = { name: string };

test("constructing it does not message its collaborators", () => {
  const { omp, action } = makeSUT();

  expect(omp.messages).toEqual([]);
  expect(action.messages).toEqual([]);
});

test("binds the key with registerShortcut", () => {
  const { sut, omp, action } = makeSUT();

  sut.bind("alt+s", action);

  expect(omp.messages).toEqual(["registerShortcut alt+s"]);
});

test("the handler remembers the context", async () => {
  const { sut, omp, action } = makeSUT();
  sut.bind("alt+s", action);

  await omp.handlers[0]!({ name: "current" });

  expect(omp.messages).toContain("remember current");
});

test("the handler runs the action after remembering the context", async () => {
  const { sut, omp, action, journal } = makeSUT();
  sut.bind("alt+s", action);

  await omp.handlers[0]!({ name: "current" });

  expect(journal).toEqual(["registerShortcut alt+s", "remember current", "run"]);
});

class OmpSpy {
  constructor(readonly messages: string[]) {}

  handlers: ((context: FakeContext) => Promise<void> | void)[] = [];

  registerShortcut = (key: string, options: { handler: (context: FakeContext) => Promise<void> | void }): void => {
    this.messages.push(`registerShortcut ${key}`);
    this.handlers.push(options.handler);
  };

  remember = (context: FakeContext): void => {
    this.messages.push(`remember ${context.name}`);
  };
}

function makeSUT() {
  const journal: string[] = [];
  const omp = new OmpSpy(journal);
  const action = new KeyActionSpy(journal);
  const sut = new OmpKeyBinder<FakeContext>(omp.registerShortcut, omp.remember);
  trackForMemoryLeaks(sut, "OmpKeyBinder");
  trackForMemoryLeaks(omp, "OmpSpy");
  trackForMemoryLeaks(action, "KeyActionSpy");
  return { sut, omp, action, journal };
}
