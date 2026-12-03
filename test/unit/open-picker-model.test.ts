import { expect, test } from "bun:test";
import { BufferedPendingDeletes } from "../../src/buffered-pending-deletes.ts";
import type { Draft } from "../../src/draft.ts";
import type { PickerCommand, PickerKey, PickerSnapshot } from "../../src/picker.ts";
import { OpenPickerModel } from "../../src/open-picker-model.ts";
import { PromptRestorer } from "../../src/prompt-restorer.ts";
import type { RemoveResult } from "../../src/store-result.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PickerKeysStub } from "../helpers/picker-keys-stub.ts";
import { PickerListSpy } from "../helpers/picker-list-spy.ts";
import { PromptInsertionSpy } from "../helpers/prompt-insertion-spy.ts";
import { PromptSpy } from "../helpers/prompt-spy.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const SELECTED: Draft = { id: 9, text: "fix the retry loop", origin: {} };
const SNAPSHOT: PickerSnapshot = {
  scope: "project",
  query: "retry",
  rows: [{ text: "fix the retry loop", age: "4m", context: "omp-stash", selected: true }],
};
const COMMANDS: Record<string, PickerCommand> = {
  enter: { do: "insert" },
  "ctrl+a": { do: "prepend" },
  "ctrl+e": { do: "append" },
  "ctrl+x": { do: "delete" },
  "ctrl+-": { do: "undo" },
  escape: { do: "close" },
  "ctrl+c": { do: "close" },
  down: { do: "move", by: 1 },
  up: { do: "move", by: -1 },
  x: { do: "type", text: "x" },
  backspace: { do: "backspace" },
  "ctrl+space": { do: "cycle-scope" },
};

function press(id: string): PickerKey {
  return { id };
}

test("constructing it does not message its collaborators", () => {
  const { list, deletes, prompt, insertion, writer } = makeSUT();

  expect(list.messages).toEqual([]);
  expect(deletes.ids()).toEqual([]);
  expect(prompt.messages).toEqual([]);
  expect(insertion.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("enter inserts the selected draft at the cursor and removes its row at once", () => {
  const { sut, insertion, writer } = makeSUT({ prompt: "typed" });

  sut.press(press("enter"));

  expect(insertion.messages).toEqual([{ insertAtCursor: "fix the retry loop" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("ctrl+a prepends the selected draft before the text with one newline and removes its row", () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed" });

  sut.press(press("ctrl+a"));

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop\ntyped" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("ctrl+e appends the selected draft after the text with one newline and removes its row", () => {
  const { sut, prompt, writer } = makeSUT({ prompt: "typed" });

  sut.press(press("ctrl+e"));

  expect(prompt.messages).toEqual([{ replace: "typed\nfix the retry loop" }]);
  expect(writer.messages).toEqual(["remove 9"]);
});

test("ctrl+a onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.press(press("ctrl+a"));

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop" }]);
});

test("ctrl+e onto a blank prompt adds no newline", () => {
  const { sut, prompt } = makeSUT({ prompt: " \n" });

  sut.press(press("ctrl+e"));

  expect(prompt.messages).toEqual([{ replace: "fix the retry loop" }]);
});

test("enter with no rows does nothing", () => {
  const { sut, prompt, insertion, writer } = makeSUT({ withRows: false });

  const state = sut.press(press("enter"));

  expect(prompt.messages).toEqual([]);
  expect(insertion.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("delete hides the row and leaves the store alone", () => {
  const { sut, deletes, writer } = makeSUT();

  const state = sut.press(press("ctrl+x"));

  expect(deletes.ids()).toEqual([9]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("undo brings the last delete back", () => {
  const { sut, deletes } = makeSUT();

  sut.press(press("ctrl+x"));
  const state = sut.press(press("ctrl+-"));

  expect(deletes.ids()).toEqual([]);
  expect(state).toBe("open");
});

test("closing commits the pending deletes in one removal", () => {
  const { sut, writer } = makeSUT();

  sut.press(press("ctrl+x"));
  const state = sut.press(press("escape"));

  expect(writer.messages).toEqual(["remove 9"]);
  expect(state).toBe("closed");
});

test("undone deletes are not committed", () => {
  const { sut, writer } = makeSUT();

  sut.press(press("ctrl+x"));
  sut.press(press("ctrl+-"));
  sut.press(press("escape"));

  expect(writer.messages).toEqual([]);
});

test("restoring a draft also commits the pending deletes", () => {
  const { sut, deletes, writer } = makeSUT();

  deletes.delete({ id: 4, text: "other", origin: {} });
  sut.press(press("enter"));

  expect(writer.messages).toEqual(["remove 9", "remove 4"]);
});

test("ctrl+c closes the picker", () => {
  const { sut } = makeSUT();

  const state = sut.press(press("ctrl+c"));

  expect(state).toBe("closed");
});

test("a move command moves the list's selection", () => {
  const { sut, list } = makeSUT();

  const state = sut.press(press("up"));

  expect(list.messages).toEqual(["move -1"]);
  expect(state).toBe("open");
});

test("a type command types into the list's query", () => {
  const { sut, list } = makeSUT();

  sut.press(press("x"));

  expect(list.messages).toEqual(["type x"]);
});

test("a backspace command widens the list's query", () => {
  const { sut, list } = makeSUT();

  sut.press(press("backspace"));

  expect(list.messages).toEqual(["backspace"]);
});

test("a cycle-scope command cycles the list's scope", () => {
  const { sut, list } = makeSUT();

  sut.press(press("ctrl+space"));

  expect(list.messages).toEqual(["cycleScope"]);
});

test("an ignored key leaves the picker open", () => {
  const { sut, list, writer } = makeSUT();

  const state = sut.press(press("f13"));

  expect(state).toBe("open");
  expect(list.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("the snapshot shows the scope, the query, the rows and the selection", () => {
  const { sut } = makeSUT();

  const snapshot = sut.snapshot();

  expect(snapshot).toEqual(SNAPSHOT);
});

test("deleted drafts that could not be removed when the picker closes are reported", () => {
  const { sut, notices } = makeSUT({ removed: { failed: "locked" } });
  sut.press(press("ctrl+x"));

  sut.press(press("escape"));

  expect(notices.messages).toEqual(["notDeleted locked"]);
});

test("a restored draft that could not be removed is reported", () => {
  const { sut, notices } = makeSUT({ removed: { failed: "locked" } });

  sut.press(press("enter"));

  expect(notices.messages).toEqual(["notRemoved locked"]);
});

test("the hints are the keys' hints", () => {
  const { sut } = makeSUT();

  expect(sut.hints()).toEqual(["enter insert", "esc close"]);
});

function makeSUT({ withRows = true, removed = { removed: 1 } as RemoveResult, prompt: current = "" } = {}) {
  const list = new PickerListSpy(withRows ? SELECTED : undefined, SNAPSHOT);
  const deletes = new BufferedPendingDeletes();
  const keys = new PickerKeysStub(COMMANDS, ["enter insert", "esc close"]);
  const prompt = new PromptSpy(current);
  const insertion = new PromptInsertionSpy();
  const restorer = new PromptRestorer(prompt, insertion);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed);
  const notices = new StashNoticesSpy();
  const sut = new OpenPickerModel(list, deletes, keys, restorer, writer, notices);
  trackForMemoryLeaks(sut, "OpenPickerModel");
  trackForMemoryLeaks(list, "PickerListSpy");
  trackForMemoryLeaks(deletes, "BufferedPendingDeletes");
  trackForMemoryLeaks(keys, "PickerKeysStub");
  trackForMemoryLeaks(prompt, "PromptSpy");
  trackForMemoryLeaks(insertion, "PromptInsertionSpy");
  trackForMemoryLeaks(restorer, "PromptRestorer");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, list, deletes, prompt, insertion, writer, notices };
}
