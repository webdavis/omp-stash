import { expect, test } from "bun:test";
import type { ContextLabel } from "../../src/context-label.ts";
import type { Draft, Origin } from "../../src/draft.ts";
import type { DraftRanker } from "../../src/draft-ranker.ts";
import type { PickerCommand } from "../../src/picker.ts";
import type { PickerModel } from "../../src/picker-model.ts";
import { OpenPickerModel } from "../../src/open-picker-model.ts";
import type { Place, Scope, ScopeFilter } from "../../src/scope.ts";
import type { RemoveResult } from "../../src/store-result.ts";
import { AgeStub } from "../helpers/age-stub.ts";
import { DraftReaderSpy } from "../helpers/draft-reader-spy.ts";
import { DraftRestoreSpy } from "../helpers/draft-restore-spy.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PickerKeysStub } from "../helpers/picker-keys-stub.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };
const UNDER: Record<Scope, ScopeFilter> = {
  path: { kind: "path", path: "/work/a" },
  project: { kind: "project", key: "/work" },
  all: { kind: "all" },
};
const NEWER: Draft = { id: 2, text: "fix the retry loop", origin: { path: "/work/a" } };
const OLDER: Draft = { id: 1, text: "write the readme", origin: { path: "/work/a" } };
const ELSEWHERE: Draft = { id: 3, text: "plan the release", origin: { path: "/work/b" } };
const EVERY_SCOPE = { path: [NEWER], project: [NEWER, OLDER], all: [NEWER, OLDER, ELSEWHERE] };
const COMMANDS: Record<string, PickerCommand> = {
  ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((letter) => [letter, { do: "type", text: letter }])),
  enter: { do: "insert" },
  "ctrl+a": { do: "prepend" },
  "ctrl+e": { do: "append" },
  "ctrl+x": { do: "delete" },
  "ctrl+-": { do: "undo" },
  escape: { do: "close" },
  "ctrl+c": { do: "close" },
  down: { do: "move", by: 1 },
  up: { do: "move", by: -1 },
  backspace: { do: "backspace" },
  "ctrl+space": { do: "cycle-scope" },
};

function press(sut: PickerModel, ...ids: string[]): "open" | "closed" {
  let state: "open" | "closed" = "open";
  for (const id of ids) state = sut.press({ id });
  return state;
}

function type(sut: PickerModel, text: string): void {
  press(sut, ...text);
}

function texts(sut: PickerModel): string[] {
  return sut.snapshot().rows.map((row) => row.text);
}

function selection(sut: PickerModel): boolean[] {
  return sut.snapshot().rows.map((row) => row.selected);
}

test("constructing it does not message its collaborators", () => {
  const { reader, drafts, writer } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(drafts.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
});

test("it starts with the scope's drafts, newest first", () => {
  const { sut, reader } = makeSUT();

  const rows = texts(sut);

  expect(rows).toEqual(["fix the retry loop", "write the readme"]);
  expect(reader.filters).toEqual([UNDER.path]);
});

test("the snapshot shows the scope, the query, the rows and the selection", () => {
  const { sut } = makeSUT({ byScope: { path: [NEWER] } });

  const snapshot = sut.snapshot();

  expect(snapshot).toEqual({
    scope: "path",
    query: "",
    empty: undefined,
    rows: [{ text: "fix the retry loop", age: "4m", context: "in /work/a", selected: true }],
  });
});

test("the selection starts on the first row", () => {
  const { sut } = makeSUT();

  const selected = selection(sut);

  expect(selected).toEqual([true, false]);
});

test("enter restores the selected draft by inserting it", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "enter");

  expect(drafts.messages).toEqual(["insert 2"]);
});

test("ctrl+a restores the selected draft by prepending it", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "ctrl+a");

  expect(drafts.messages).toEqual(["prepend 2"]);
});

test("ctrl+e restores the selected draft by appending it", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "ctrl+e");

  expect(drafts.messages).toEqual(["append 2"]);
});

test("the restored draft is the one on the selected row", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "down", "enter");

  expect(drafts.messages).toEqual(["insert 1"]);
});

test("enter with no rows does nothing", () => {
  const { sut, drafts, writer } = makeSUT({ byScope: {} });

  const state = press(sut, "enter");

  expect(drafts.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("moving down selects the next row", () => {
  const { sut } = makeSUT();

  const state = press(sut, "down");

  expect(selection(sut)).toEqual([false, true]);
  expect(state).toBe("open");
});

test("moving up selects the previous row", () => {
  const { sut } = makeSUT();

  press(sut, "down", "up");

  expect(selection(sut)).toEqual([true, false]);
});

test("the selection stops at the last row", () => {
  const { sut } = makeSUT();

  press(sut, "down", "down");

  expect(selection(sut)).toEqual([false, true]);
});

test("the selection stops at the first row", () => {
  const { sut } = makeSUT();

  press(sut, "up");

  expect(selection(sut)).toEqual([true, false]);
});

test("typing narrows the rows by rank", () => {
  const { sut } = makeSUT();

  type(sut, "retry");

  expect(sut.snapshot().query).toBe("retry");
  expect(texts(sut)).toEqual(["fix the retry loop"]);
});

test("backspace widens the rows again", () => {
  const { sut } = makeSUT();

  type(sut, "zz");
  press(sut, "backspace", "backspace");

  expect(sut.snapshot().query).toBe("");
  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
});

test("the selection returns to the first row when the query changes", () => {
  const { sut } = makeSUT();

  press(sut, "down");
  type(sut, "e");

  expect(selection(sut)).toEqual([true, false]);
});

test("the selection returns to the first row when backspace shortens the query", () => {
  const { sut } = makeSUT();

  type(sut, "e");
  press(sut, "down", "backspace");

  expect(selection(sut)).toEqual([true, false]);
});

test("cycling the scope from path reloads the project's rows", () => {
  const { sut } = makeSUT({ byScope: EVERY_SCOPE });

  const state = press(sut, "ctrl+space");

  expect(sut.snapshot().scope).toBe("project");
  expect(texts(sut)).toHaveLength(2);
  expect(state).toBe("open");
});

test("cycling the scope from project reloads every draft", () => {
  const { sut } = makeSUT({ scope: "project", byScope: EVERY_SCOPE });

  press(sut, "ctrl+space");

  expect(sut.snapshot().scope).toBe("all");
  expect(texts(sut)).toHaveLength(3);
});

test("cycling the scope from all goes back to path", () => {
  const { sut } = makeSUT({ scope: "all", byScope: EVERY_SCOPE });

  press(sut, "ctrl+space");

  expect(sut.snapshot().scope).toBe("path");
  expect(texts(sut)).toHaveLength(1);
});

test("the selection returns to the first row when the scope changes", () => {
  const { sut } = makeSUT({ byScope: EVERY_SCOPE });

  press(sut, "ctrl+space", "down", "ctrl+space");

  expect(selection(sut)).toEqual([true, false, false]);
});

test("an empty scope reports nothing stashed", () => {
  const { sut } = makeSUT({ byScope: {} });

  const { rows, empty } = sut.snapshot();

  expect(rows).toEqual([]);
  expect(empty).toBe("nothing stashed");
});

test("a query with no match reports no match", () => {
  const { sut } = makeSUT();

  type(sut, "zzz");

  const { rows, empty } = sut.snapshot();
  expect(rows).toEqual([]);
  expect(empty).toBe("no match");
});

test("one snapshot ranks the drafts once", () => {
  const { sut, ranker } = makeSUT();

  sut.snapshot();

  expect(ranker.messages).toEqual(["rank 2 "]);
});

test("it reads each scope from the store once", () => {
  const { sut, reader } = makeSUT();

  sut.snapshot();
  type(sut, "e");
  press(sut, "ctrl+x");
  sut.snapshot();

  expect(reader.messages).toEqual(["list path undefined"]);
});

test("delete hides the row and leaves the store alone", () => {
  const { sut, writer } = makeSUT();

  const state = press(sut, "ctrl+x");

  expect(texts(sut)).toEqual(["write the readme"]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("the selection falls back to the last row when a delete hides the selected one", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "down", "ctrl+x");

  expect(selection(sut)).toEqual([true]);
  press(sut, "enter");
  expect(drafts.messages).toEqual(["insert 2"]);
});

test("undo brings the last delete back", () => {
  const { sut } = makeSUT();

  press(sut, "ctrl+x");
  const state = press(sut, "ctrl+-");

  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
  expect(state).toBe("open");
});

test("undo brings deletes back newest first", () => {
  const { sut } = makeSUT();

  press(sut, "ctrl+x", "ctrl+x", "ctrl+-");

  expect(texts(sut)).toEqual(["write the readme"]);
});

test("undo with nothing deleted changes nothing", () => {
  const { sut, writer } = makeSUT();

  const state = press(sut, "ctrl+-");

  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("closing with nothing deleted leaves the store alone", () => {
  const { sut, writer } = makeSUT();

  const state = press(sut, "escape");

  expect(writer.messages).toEqual([]);
  expect(state).toBe("closed");
});

test("closing commits the pending deletes in one removal", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x", "ctrl+x");
  const state = press(sut, "escape");

  expect(writer.messages).toEqual(["remove 2,1"]);
  expect(state).toBe("closed");
});

test("undone deletes are not committed", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x", "ctrl+x", "ctrl+-", "escape");

  expect(writer.messages).toEqual(["remove 2"]);
});

test("restoring a draft also commits the pending deletes", () => {
  const { sut, journal } = makeSUT();

  const state = press(sut, "ctrl+x", "enter");

  expect(journal).toEqual(["insert 1", "remove 2"]);
  expect(state).toBe("closed");
});

test("ctrl+c closes the picker", () => {
  const { sut } = makeSUT();

  const state = press(sut, "ctrl+c");

  expect(state).toBe("closed");
});

test("an ignored key leaves the picker open and unchanged", () => {
  const { sut, writer } = makeSUT();
  const before = sut.snapshot();

  const state = press(sut, "f13");

  expect(state).toBe("open");
  expect(sut.snapshot()).toEqual(before);
  expect(writer.messages).toEqual([]);
});

test("deleted drafts that could not be removed when the picker closes are reported", () => {
  const { sut, notices } = makeSUT({ removed: { failed: "locked" } });
  press(sut, "ctrl+x");

  press(sut, "escape");

  expect(notices.messages).toEqual(["notDeleted locked"]);
});

test("the hints are the keys' hints", () => {
  const { sut } = makeSUT();

  expect(sut.hints()).toEqual(["enter insert", "esc close"]);
});

class DraftRankerSpy implements DraftRanker {
  readonly messages: string[] = [];

  rank(drafts: Draft[], query: string): Draft[] {
    this.messages.push(`rank ${drafts.length} ${query}`);
    return drafts.filter((draft) => draft.text.includes(query));
  }
}

class ContextLabelStub implements ContextLabel {
  of(origin: Origin): string {
    return `in ${origin.path}`;
  }
}

function makeSUT({
  scope = "path" as Scope,
  byScope = { path: [NEWER, OLDER] } as Partial<Record<Scope, Draft[]>>,
  removed = { removed: 1 } as RemoveResult,
} = {}) {
  const journal: string[] = [];
  const reader = new DraftReaderSpy((filter) => byScope[filter.kind] ?? []);
  const ranker = new DraftRankerSpy();
  const age = new AgeStub("4m");
  const labels = new ContextLabelStub();
  const keys = new PickerKeysStub(COMMANDS, ["enter insert", "esc close"]);
  const drafts = new DraftRestoreSpy("restored", journal);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed, journal);
  const notices = new StashNoticesSpy();
  const sut = new OpenPickerModel(reader, ranker, keys, drafts, writer, notices, age, labels, PLACE, scope);
  trackForMemoryLeaks(sut, "OpenPickerModel");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(ranker, "DraftRankerSpy");
  trackForMemoryLeaks(age, "AgeStub");
  trackForMemoryLeaks(labels, "ContextLabelStub");
  trackForMemoryLeaks(keys, "PickerKeysStub");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, journal, reader, ranker, drafts, writer, notices };
}
