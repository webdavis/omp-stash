import { expect, test } from "bun:test";
import { OmpKeyBinder } from "../../../src/keys/omp-key-binder.ts";
import { KeyActionSpy } from "../../helpers/key-action-spy.ts";
import { OmpShortcutSpy, type FakeContext } from "../../helpers/omp-shortcut-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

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

test("the handler runs the action after remembering the context", async () => {
  const { sut, omp, action, journal } = makeSUT();
  sut.bind("alt+s", action);

  await omp.handlers[0]!({ name: "current" });

  expect(journal).toEqual(["registerShortcut alt+s", "remember current", "run"]);
});

function makeSUT() {
  const journal: string[] = [];
  const omp = new OmpShortcutSpy(journal);
  const action = new KeyActionSpy(journal);
  const sut = new OmpKeyBinder<FakeContext>(omp.registerShortcut, omp.remember);
  trackForMemoryLeaks(sut, "OmpKeyBinder");
  trackForMemoryLeaks(omp, "OmpShortcutSpy");
  trackForMemoryLeaks(action, "KeyActionSpy");
  return { sut, omp, action, journal };
}
