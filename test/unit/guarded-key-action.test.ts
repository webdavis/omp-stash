import { expect, test } from "bun:test";
import { GuardedKeyAction } from "../../src/guarded-key-action.ts";
import type { KeyAction } from "../../src/key-action.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { action } = makeSUT();

  expect(action.messages).toEqual([]);
});

test("it runs the action in an interactive main session", async () => {
  const { sut, action } = makeSUT({ interactiveMain: true });

  await sut.run();

  expect(action.messages).toEqual(["run"]);
});

test("it does nothing outside an interactive main session", async () => {
  const { sut, action } = makeSUT({ interactiveMain: false });

  await sut.run();

  expect(action.messages).toEqual([]);
});

class KeyActionSpy implements KeyAction {
  readonly messages: string[] = [];

  async run(): Promise<void> {
    this.messages.push("run");
  }
}

function makeSUT({ interactiveMain = true } = {}) {
  const action = new KeyActionSpy();
  const kind = new SessionKindStub(interactiveMain);
  const sut = new GuardedKeyAction(action, kind);
  trackForMemoryLeaks(sut, "GuardedKeyAction");
  trackForMemoryLeaks(action, "KeyActionSpy");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, action };
}
