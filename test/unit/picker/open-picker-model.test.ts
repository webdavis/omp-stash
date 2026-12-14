import { expect, test } from "bun:test";
import type { Clock } from "../../../src/clock/clock.ts";
import type { ChosenOutcome } from "../../../src/stash/draft-restore.ts";
import type { Draft } from "../../../src/draft/draft.ts";
import type { PickerCommand, PickerEditCommand } from "../../../src/picker/picker.ts";
import type { PickerAnswer, PickerModel } from "../../../src/picker/picker-model.ts";
import { OpenPickerModel } from "../../../src/picker/open-picker-model.ts";
import type { Place, Scope, ScopeFilter } from "../../../src/draft/scope.ts";
import type { RemoveResult, UpdateResult } from "../../../src/draft/store-result.ts";
import type { EditorMode } from "../../../src/editor/draft-editor.ts";
import type { Verdict } from "../../../src/draft/verdict.ts";
import { AdmissionStub } from "../../helpers/admission-stub.ts";
import { AdvancingClockStub } from "../../helpers/advancing-clock-stub.ts";
import { ClipboardSpy } from "../../helpers/clipboard-spy.ts";
import { ChangeMarkerSpy } from "../../helpers/change-marker-spy.ts";
import { ClockStub } from "../../helpers/clock-stub.ts";
import { DraftRankerSpy } from "../../helpers/draft-ranker-spy.ts";
import { DraftReaderSpy } from "../../helpers/draft-reader-spy.ts";
import { DraftRestoreSpy } from "../../helpers/draft-restore-spy.ts";
import { DraftEditorsSpy } from "../../helpers/draft-editors-spy.ts";
import { DraftWriterSpy } from "../../helpers/draft-writer-spy.ts";
import { PreviewMemorySpy } from "../../helpers/preview-memory-spy.ts";
import { PickerKeysStub } from "../../helpers/picker-keys-stub.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const NOW = new Date(2026, 0, 10, 12, 0);
const HOME = "/work";
const PLACE: Place = { path: "/work/a", projectKey: "/work" };
const UNDER: Record<Scope, ScopeFilter> = {
  path: { kind: "path", path: "/work/a" },
  project: { kind: "project", key: "/work" },
  all: { kind: "all" },
};
const NEWER: Draft = {
  id: 2,
  text: "fix the retry loop",
  stashedAt: new Date(NOW.getTime() - 4 * 60_000),
  origin: { path: "/work/a" },
};
const OLDER: Draft = { id: 1, text: "write the readme", origin: { path: "/work/a" } };
const ELSEWHERE: Draft = { id: 3, text: "plan the release", origin: { path: "/work/b" } };
const EVERY_SCOPE = { path: [NEWER], project: [NEWER, OLDER], all: [NEWER, OLDER, ELSEWHERE] };
const COMMANDS: Record<string, PickerCommand> = {
  ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((letter) => [letter, { do: "type", text: letter }])),
  enter: { do: "insert" },
  "alt+i": { do: "insert-keep" },
  tab: { do: "mark" },
  "ctrl+y": { do: "copy" },
  "ctrl+a": { do: "prepend" },
  "ctrl+e": { do: "append" },
  "ctrl+x": { do: "delete" },
  "ctrl+-": { do: "undo" },
  escape: { do: "close" },
  "ctrl+c": { do: "close" },
  down: { do: "move", by: 1 },
  up: { do: "move", by: -1 },
  backspace: { do: "edit", edit: { to: "left", cut: true } },
  "ctrl+space": { do: "cycle-scope" },
  "ctrl+/": { do: "help" },
  "alt+p": { do: "preview" },
  "ctrl+shift+n": { do: "scroll-preview", by: 1 },
  "ctrl+shift+p": { do: "scroll-preview", by: -1 },
  "alt+r": { do: "raw" },
  "alt+e": { do: "edit-draft" },
  "ctrl+g": { do: "external" },
};
const EDIT_COMMANDS: Record<string, PickerEditCommand> = {
  "ctrl+s": "save",
  "ctrl+c": "cancel",
  "ctrl+g": "external",
};
const EDIT_HINTS = [
  { key: "ctrl-s", does: "save", compact: true as const },
  { key: "ctrl-c", does: "cancel", compact: true as const },
  { key: "ctrl-g", does: "editor", compact: true as const },
];
const HINTS = [
  { key: "enter", does: "insert" },
  { key: "esc", does: "close" },
];

function press(sut: PickerModel, ...ids: string[]): PickerAnswer {
  let state: PickerAnswer = "open";
  for (const id of ids) state = sut.press({ id });
  return state;
}

function type(sut: PickerModel, text: string): void {
  press(sut, ...text);
}

function texts(sut: PickerModel): string[] {
  return sut.snapshot().rows.map((row) => row.text);
}

function listed(reader: DraftReaderSpy): ScopeFilter[] {
  return reader.filters.filter((_, index) => reader.messages[index].startsWith("list"));
}

function deleted(sut: PickerModel): boolean[] {
  return sut.snapshot().rows.map((row) => row.deleted === true);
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
  expect(listed(reader)).toEqual([UNDER.path]);
});

test("the snapshot shows the scope, the query, the rows and the selection", () => {
  const { sut } = makeSUT({ byScope: { path: [NEWER] } });

  const snapshot = sut.snapshot();

  expect(snapshot).toEqual({
    scope: "path",
    query: "",
    cursor: 0,
    empty: undefined,
    scopes: [
      { scope: "path", count: 1 },
      { scope: "project", count: 0 },
      { scope: "all", count: 0 },
    ],
    total: 1,
    scoped: [{ text: "fix the retry loop", age: "4m", place: "~/a" }],
    help: false,
    rows: [{ text: "fix the retry loop", age: "4m", place: "~/a", selected: true, hits: [] }],
    preview: {
      text: "fix the retry loop",
      hits: [],
      age: "4m",
      place: "~/a",
      path: "~/a",
      time: "today 11:56",
      scroll: 0,
      raw: false,
    },
  });
});

test("every row of one snapshot shows its age from the same moment", () => {
  const stashedAt = new Date(NOW.getTime() - 4 * 60_000);
  const both = [
    { ...NEWER, stashedAt },
    { ...OLDER, stashedAt },
  ];
  const { sut } = makeSUT({ byScope: { path: both }, clock: new AdvancingClockStub(NOW, 60 * 60_000) });

  const ages = sut.snapshot().rows.map((row) => row.age);

  expect(ages).toEqual(["4m", "4m"]);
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

test("alt+i inserts the selected draft, keeps it in the stash and closes the picker", () => {
  const { sut, drafts, writer } = makeSUT();

  const state = press(sut, "alt+i");

  expect(drafts.messages).toEqual(["copied insert 2"]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("closed");
});

test("alt+i also commits the pending deletes", () => {
  const { sut, journal } = makeSUT();

  press(sut, "ctrl+x", "down", "alt+i");

  expect(journal).toEqual(["copied insert 1", "remove 2"]);
});

test("with marked drafts, enter inserts the marked drafts in list order instead of the chosen one", () => {
  const { sut, drafts } = makeSUT({ byScope: EVERY_SCOPE, scope: "all" });

  press(sut, "down", "down", "tab", "up", "up", "tab", "enter");

  expect(drafts.messages).toEqual(["insert 2 3"]);
});

test("with marked drafts, alt+i inserts and keeps the marked drafts", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "tab", "tab", "alt+i");

  expect(drafts.messages).toEqual(["copied insert 2 1"]);
});

test("enter does nothing while the filter hides every marked draft", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "tab");
  type(sut, "readme");
  const state = press(sut, "enter");

  expect(drafts.messages).toEqual([]);
  expect(state).toBe("open");
});

test("ctrl+y copies the chosen draft, says so and keeps the picker open", () => {
  const { sut, clipboard, notices, drafts, writer } = makeSUT();

  const state = press(sut, "down", "ctrl+y");

  expect(clipboard.copies).toEqual(["write the readme"]);
  expect(notices.messages).toEqual(["copied 1"]);
  expect(drafts.messages).toEqual([]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("with marked drafts, ctrl+y copies them in list order with a blank line between", () => {
  const { sut, clipboard, notices } = makeSUT();

  press(sut, "tab", "tab", "ctrl+y");

  expect(clipboard.copies).toEqual(["fix the retry loop\n\nwrite the readme"]);
  expect(notices.messages).toEqual(["copied 2"]);
});

test("ctrl+y on a deleted draft copies nothing", () => {
  const { sut, clipboard, notices } = makeSUT();

  press(sut, "ctrl+x", "ctrl+y");

  expect(clipboard.copies).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("a restore hands over the draft with the text the picker showed", () => {
  const { sut, drafts } = makeSUT();

  press(sut, "enter");

  expect(drafts.chosenDrafts).toEqual([NEWER]);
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

test("typing narrows the rows by rank", () => {
  const { sut } = makeSUT();

  type(sut, "retry");

  expect(sut.snapshot().query).toBe("retry");
  expect(texts(sut)).toEqual(["fix the retry loop"]);
});

test("each row carries where the ranker found the filter in its text", () => {
  const { sut } = makeSUT();

  type(sut, "retry");

  expect(sut.snapshot().rows[0].hits).toEqual([8, 9, 10, 11, 12]);
});

test("backspace widens the rows again", () => {
  const { sut } = makeSUT();

  type(sut, "zz");
  press(sut, "backspace", "backspace");

  expect(sut.snapshot().query).toBe("");
  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
});

test("cycling the scope reads the next scope's drafts", () => {
  const { sut, reader } = makeSUT({ byScope: EVERY_SCOPE });
  sut.snapshot();

  const state = press(sut, "ctrl+space");

  expect(sut.snapshot().scope).toBe("project");
  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
  expect(listed(reader)).toEqual([UNDER.path, UNDER.project]);
  expect(state).toBe("open");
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

  expect(reader.messages).toEqual(["list path undefined", "count path", "count project", "count all"]);
});

test("the snapshot counts the drafts of each scope at the picker's place", () => {
  const { sut, reader } = makeSUT({ byScope: EVERY_SCOPE });

  const { scopes } = sut.snapshot();

  expect(scopes).toEqual([
    { scope: "path", count: 1 },
    { scope: "project", count: 2 },
    { scope: "all", count: 3 },
  ]);
  expect(reader.filters.slice(1)).toEqual([UNDER.path, UNDER.project, UNDER.all]);
});

test("tab marks the chosen draft and moves the choice down one", () => {
  const { sut } = makeSUT();

  press(sut, "tab");

  const rows = sut.snapshot().rows;
  expect(rows.map((row) => row.marked === true)).toEqual([true, false]);
  expect(rows.map((row) => row.selected)).toEqual([false, true]);
});

test("tab on a marked draft takes its mark away", () => {
  const { sut } = makeSUT();

  press(sut, "tab", "up", "tab");

  expect(sut.snapshot().rows.map((row) => row.marked === true)).toEqual([false, false]);
});

test("tab leaves a deleted draft unmarked", () => {
  const { sut } = makeSUT();

  press(sut, "ctrl+x", "tab");

  expect(sut.snapshot().rows.map((row) => row.marked === true)).toEqual([false, false]);
});

test("a mark stays on its draft when the filter moves the rows", () => {
  const { sut } = makeSUT();

  press(sut, "down", "tab");
  type(sut, "readme");

  expect(sut.snapshot().rows).toMatchObject([{ text: "write the readme", marked: true }]);
});

test("delete keeps the row, marks it deleted and leaves the store alone", () => {
  const { sut, writer } = makeSUT();

  const state = press(sut, "ctrl+x");

  expect(deleted(sut)).toEqual([true, false]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("a pending delete stays marked in each scope the picker changes to", () => {
  const reread = { path: [NEWER], project: [{ ...NEWER }, OLDER], all: [{ ...NEWER }, OLDER, ELSEWHERE] };
  const { sut, writer } = makeSUT({ byScope: reread });
  press(sut, "ctrl+x");

  press(sut, "ctrl+space");
  const project = deleted(sut);
  press(sut, "ctrl+space");
  const all = deleted(sut);

  expect(project).toEqual([true, false]);
  expect(all).toEqual([true, false, false]);
  expect(writer.messages).toEqual([]);
});

test("with marked drafts, delete deletes each marked draft and takes the marks away", () => {
  const { sut, writer } = makeSUT();

  press(sut, "tab", "tab", "ctrl+x");
  const rows = sut.snapshot().rows;
  press(sut, "escape");

  expect(rows.map((row) => row.deleted === true)).toEqual([true, true]);
  expect(rows.map((row) => row.marked === true)).toEqual([false, false]);
  expect(writer.removals).toEqual([[NEWER, OLDER]]);
});

test("undo brings the last delete back and leaves the store alone", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x");
  const state = press(sut, "ctrl+-");

  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
  expect(writer.messages).toEqual([]);
  expect(state).toBe("open");
});

test("undo after a scope change brings the delete back", () => {
  const { sut, writer } = makeSUT({ byScope: EVERY_SCOPE });
  press(sut, "ctrl+x", "ctrl+space");

  press(sut, "ctrl+-");

  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
  expect(writer.messages).toEqual([]);
});

test("undo in a scope that does not show the deleted draft cancels its delete", () => {
  const { sut, writer } = makeSUT({ scope: "all", byScope: EVERY_SCOPE });
  press(sut, "down", "down", "ctrl+x", "ctrl+space");

  press(sut, "ctrl+-");
  const rows = texts(sut);
  press(sut, "escape");

  expect(rows).toEqual(["fix the retry loop"]);
  expect(writer.messages).toEqual([]);
});

test("closing with nothing deleted leaves the store alone", () => {
  const { sut, writer } = makeSUT();

  const state = press(sut, "escape");

  expect(writer.messages).toEqual([]);
  expect(state).toBe("closed");
});

test("closing commits the pending deletes in one removal", () => {
  const { sut, writer, notices } = makeSUT({ removed: { removed: 2 } });

  press(sut, "ctrl+x", "down", "ctrl+x");
  const state = press(sut, "escape");

  expect(writer.messages).toEqual(["remove 2,1"]);
  expect(notices.messages).toEqual([]);
  expect(state).toBe("closed");
});

test("closing commits the deletes made in each scope in one removal", () => {
  const { sut, writer } = makeSUT({ byScope: EVERY_SCOPE });
  press(sut, "ctrl+x", "ctrl+space", "down", "ctrl+x");

  press(sut, "escape");

  expect(writer.messages).toEqual(["remove 2,1"]);
});

test("closing hands the writer the deleted drafts with the text the picker showed", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x", "down", "ctrl+x", "escape");

  expect(writer.removals).toEqual([[NEWER, OLDER]]);
});

test("undone deletes are not committed", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x", "down", "ctrl+x", "ctrl+-", "escape");

  expect(writer.messages).toEqual(["remove 2"]);
});

test("restoring a draft also commits the pending deletes", () => {
  const { sut, journal } = makeSUT();

  const state = press(sut, "ctrl+x", "down", "enter");

  expect(journal).toEqual(["insert 1", "remove 2"]);
  expect(state).toBe("closed");
});

test("insert, keep, above and below leave a deleted draft alone", () => {
  const { sut, drafts } = makeSUT();
  press(sut, "ctrl+x");

  const states = ["enter", "alt+i", "ctrl+a", "ctrl+e"].map((key) => press(sut, key));

  expect(states).toEqual(["open", "open", "open", "open"]);
  expect(drafts.messages).toEqual([]);
});

test("deleting a deleted draft again changes nothing", () => {
  const { sut, writer } = makeSUT();

  press(sut, "ctrl+x", "ctrl+x", "escape");

  expect(writer.messages).toEqual(["remove 2"]);
});

test("ctrl+c closes the picker", () => {
  const { sut } = makeSUT();

  const state = press(sut, "ctrl+c");

  expect(state).toBe("closed");
});

test("ctrl+/ shows the full key table and hides it again", () => {
  const { sut } = makeSUT();
  const before = sut.snapshot().help;

  const state = press(sut, "ctrl+/");
  const shown = sut.snapshot().help;
  press(sut, "ctrl+/");

  expect([before, shown, sut.snapshot().help]).toEqual([false, true, false]);
  expect(state).toBe("open");
});

test("alt+p hides the preview and shows it again, and remembers each change", () => {
  const { sut, memory } = makeSUT();

  press(sut, "alt+p", "alt+p");

  expect(memory.messages).toEqual(["remember false", "remember true"]);
});

test("alt+p takes the chosen draft out of the snapshot's preview", () => {
  const { sut } = makeSUT();

  press(sut, "alt+p");

  expect(sut.snapshot().preview).toBeUndefined();
});
test("alt+r shows the preview's raw text and the drawn text again", () => {
  const { sut } = makeSUT();
  const before = sut.snapshot().preview?.raw;

  const state = press(sut, "alt+r");
  const raw = sut.snapshot().preview?.raw;
  press(sut, "alt+r");

  expect([before, raw, sut.snapshot().preview?.raw]).toEqual([false, true, false]);
  expect(state).toBe("open");
});

test("ctrl+shift+n scrolls the preview down as far as the view allows", () => {
  const { sut } = makeSUT();
  sut.previewLimit(2);

  press(sut, "ctrl+shift+n", "ctrl+shift+n", "ctrl+shift+n");

  expect(sut.snapshot().preview?.scroll).toBe(2);
});

test("ctrl+shift+p scrolls the preview up and stops at the top", () => {
  const { sut } = makeSUT();
  sut.previewLimit(5);

  press(sut, "ctrl+shift+n", "ctrl+shift+n", "ctrl+shift+p", "ctrl+shift+p", "ctrl+shift+p");

  expect(sut.snapshot().preview?.scroll).toBe(0);
});

test("the preview does not scroll before the view gives its limit", () => {
  const { sut } = makeSUT();

  press(sut, "ctrl+shift+n");

  expect(sut.snapshot().preview?.scroll).toBe(0);
});

test("another chosen draft shows its preview from the top", () => {
  const { sut } = makeSUT();
  sut.previewLimit(5);
  press(sut, "ctrl+shift+n", "ctrl+shift+n");

  press(sut, "down");

  expect(sut.snapshot().preview?.scroll).toBe(0);
});

test("a picker opened after the preview was hidden starts with it hidden", () => {
  const { sut, memory } = makeSUT({ previewShown: false });

  press(sut, "alt+p");

  expect(memory.messages).toEqual(["remember true"]);
});

test("alt+e opens the chosen draft in the editor with the preview shown, and keys then go to the editor", () => {
  const { sut, editors } = makeSUT({ previewShown: false });
  press(sut, "down");

  const state = press(sut, "alt+e");
  sut.press({ id: "x", printable: "!" });
  const snapshot = sut.snapshot();

  expect(state).toBe("open");
  expect(editors.messages).toEqual(["open write the readme"]);
  expect(snapshot.editing).toEqual({
    text: "write the readme!",
    cursor: 17,
    mode: "plain",
    pending: "",
    discard: false,
  });
  expect(snapshot.preview?.text).toBe("write the readme");
  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme"]);
});

test("ctrl+s writes the edited text, leaves the editor and reads the drafts again", () => {
  const { sut, writer, reader } = makeSUT();
  press(sut, "alt+e");
  sut.press({ id: "x", printable: "!" });

  const state = press(sut, "ctrl+s");
  const snapshot = sut.snapshot();

  expect(state).toBe("open");
  expect(writer.messages).toEqual(["update 2 fix the retry loop!"]);
  expect(snapshot.editing).toBeUndefined();
  expect(listed(reader)).toEqual([UNDER.path, UNDER.path]);
});

test("the saved draft stays chosen when the drafts read again come in another order", () => {
  const stored = { path: [NEWER, OLDER] };
  const { sut } = makeSUT({ byScope: stored });
  press(sut, "down", "alt+e");
  stored.path = [ELSEWHERE, NEWER, OLDER];

  press(sut, "ctrl+s");

  expect(sut.snapshot().rows.find((row) => row.selected)?.text).toBe("write the readme");
});

test("ctrl+s on blank text keeps editing, writes nothing and says an empty draft is not saved", () => {
  const { sut, writer, notices, editors } = makeSUT();
  press(sut, "alt+e");
  editors.opened[0].replace(" \n ");

  press(sut, "ctrl+s");

  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual(["emptyDraft"]);
  expect(sut.snapshot().editing?.text).toBe(" \n ");
});

test("ctrl+s on a draft the stash would not take keeps editing, writes nothing and says why", () => {
  const { sut, writer, notices } = makeSUT({ verdict: { admitted: false, reason: "chip" } });
  press(sut, "alt+e");

  press(sut, "ctrl+s");

  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual(["refused chip"]);
  expect(sut.snapshot().editing).toBeDefined();
});

test("a save the stash fails keeps editing and says why", () => {
  const { sut, notices } = makeSUT({ updated: { failed: "locked" } });
  press(sut, "alt+e");

  press(sut, "ctrl+s");

  expect(notices.messages).toEqual(["failed locked"]);
  expect(sut.snapshot().editing).toBeDefined();
});

test("a save that finds the draft changed in the stash leaves the editor and says so", () => {
  const { sut, notices } = makeSUT({ updated: { updated: 0 } });
  press(sut, "alt+e");

  press(sut, "ctrl+s");

  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
  expect(sut.snapshot().editing).toBeUndefined();
});

test("ctrl+g in the list hands the chosen draft's text to the user's editor", () => {
  const { sut } = makeSUT();

  const state = press(sut, "down", "ctrl+g");

  expect(state).toBe("external");
  expect(sut.handoff()).toEqual(["write the readme"]);
});

test("with marked drafts, ctrl+g hands the marked drafts' texts to the user's editor in list order", () => {
  const { sut } = makeSUT();

  press(sut, "down", "tab", "up", "tab");

  expect(press(sut, "ctrl+g")).toBe("external");
  expect(sut.handoff()).toEqual(["fix the retry loop", "write the readme"]);
});

test("ctrl+g on a deleted draft opens no editor", () => {
  const { sut } = makeSUT();

  const state = press(sut, "ctrl+x", "ctrl+g");

  expect(state).toBe("open");
});

test("ctrl+g in the list with no editor set says so", () => {
  const { sut, notices } = makeSUT();
  press(sut, "ctrl+g");

  sut.returned("no editor");

  expect(notices.messages).toEqual(["noEditor"]);
});

test("a draft whose file the user's editor changed is written back, and the drafts are read again", () => {
  const { sut, writer, reader } = makeSUT();
  press(sut, "down", "ctrl+g");

  sut.returned(["write the readme first"]);

  expect(writer.messages).toEqual(["update 1 write the readme first"]);
  expect(listed(reader)).toEqual([UNDER.path, UNDER.path]);
  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([false, true]);
});

test("of several drafts in the user's editor, only those whose files changed are written back", () => {
  const { sut, writer } = makeSUT();
  press(sut, "tab", "tab", "ctrl+g");

  sut.returned(["fix the retry loop", "write the readme first"]);

  expect(writer.messages).toEqual(["update 1 write the readme first"]);
});

test("a file the user's editor emptied, or an editor that failed, leaves the draft alone", () => {
  const { sut, writer } = makeSUT();
  press(sut, "tab", "tab", "ctrl+g");

  sut.returned([" \n", undefined]);

  expect(writer.messages).toEqual([]);
});

test("a changed file the stash would not take is not written back, and says why", () => {
  const { sut, writer, notices } = makeSUT({ verdict: { admitted: false, reason: "too long" } });
  press(sut, "ctrl+g");

  sut.returned(["fix the retry loop twice"]);

  expect(writer.messages).toEqual([]);
  expect(notices.messages).toEqual(["refused too long"]);
});

test("a changed file the stash fails to write, or finds changed, says so", () => {
  const failed = makeSUT({ updated: { failed: "locked" } });
  const changed = makeSUT({ updated: { updated: 0 } });
  press(failed.sut, "ctrl+g");
  press(changed.sut, "ctrl+g");

  failed.sut.returned(["fix the retry loop twice"]);
  changed.sut.returned(["fix the retry loop twice"]);

  expect(failed.notices.messages).toEqual(["failed locked"]);
  expect(changed.notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("a left click on a draft chooses it", () => {
  const { sut, drafts } = makeSUT();

  const state = sut.point({ on: "row", index: 1 }, "left");

  expect(state).toBe("open");
  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([false, true]);
  expect(drafts.messages).toEqual([]);
});

test("a left click on the chosen draft inserts it", () => {
  const { sut, drafts } = makeSUT();

  const state = sut.point({ on: "row", index: 0 }, "left");

  expect(state).toBe("closed");
  expect(drafts.messages).toEqual(["insert 2"]);
});

test("another button's click on a draft does nothing", () => {
  const { sut, drafts } = makeSUT();

  const states = [sut.point({ on: "row", index: 0 }, "right"), sut.point({ on: "row", index: 1 }, "middle")];

  expect(states).toEqual(["open", "open"]);
  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
  expect(drafts.messages).toEqual([]);
});

test("a left click on a tab switches to its scope and reads its drafts", () => {
  const { sut, reader } = makeSUT({ byScope: EVERY_SCOPE });

  sut.point({ on: "tab", scope: "all" }, "left");

  expect(sut.snapshot().scope).toBe("all");
  expect(texts(sut)).toEqual(["fix the retry loop", "write the readme", "plan the release"]);
  expect(listed(reader)).toEqual([UNDER.all]);
});

test("a left click on the current tab keeps the chosen draft", () => {
  const { sut } = makeSUT();
  press(sut, "down");

  sut.point({ on: "tab", scope: "path" }, "left");

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([false, true]);
});

test("the wheel over the list or a draft moves the choice one row, and stops at the ends", () => {
  const { sut } = makeSUT();

  const chosen = () => sut.snapshot().rows.findIndex((row) => row.selected);

  sut.point({ on: "list" }, "wheel-down");
  const once = chosen();
  sut.point({ on: "row", index: 0 }, "wheel-down");
  const past = chosen();
  sut.point({ on: "list" }, "wheel-up");
  sut.point({ on: "row", index: 1 }, "wheel-up");

  expect([once, past, chosen()]).toEqual([1, 1, 0]);
});

test("the wheel over the preview scrolls it three rows", () => {
  const { sut } = makeSUT();
  sut.previewLimit(10);

  sut.point({ on: "preview" }, "wheel-down");
  sut.point({ on: "preview" }, "wheel-down");
  const down = sut.snapshot().preview?.scroll;
  sut.point({ on: "preview" }, "wheel-up");

  expect(down).toBe(6);
  expect(sut.snapshot().preview?.scroll).toBe(3);
});

test("a click while a draft is edited does nothing", () => {
  const { sut } = makeSUT();
  press(sut, "alt+e");

  sut.point({ on: "row", index: 1 }, "left");

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
});

test("ctrl+c leaves an unchanged edit, writes nothing and keeps the picker open", () => {
  const { sut, writer } = makeSUT();
  press(sut, "alt+e");

  const state = press(sut, "ctrl+c");

  expect(state).toBe("open");
  expect(writer.messages).toEqual([]);
  expect(sut.snapshot().editing).toBeUndefined();
});

test("ctrl+c on changed text first asks, and a second ctrl+c drops the changes", () => {
  const { sut, writer } = makeSUT();
  press(sut, "alt+e");
  sut.press({ id: "x", printable: "!" });

  press(sut, "ctrl+c");
  const asking = sut.snapshot().editing;
  press(sut, "ctrl+c");

  expect(asking).toMatchObject({ text: "fix the retry loop!", discard: true });
  expect(sut.snapshot().editing).toBeUndefined();
  expect(writer.messages).toEqual([]);
});

test("any other key after the question goes on editing, and the next ctrl+c asks again", () => {
  const { sut } = makeSUT();
  press(sut, "alt+e");
  sut.press({ id: "x", printable: "!" });

  press(sut, "ctrl+c");
  sut.press({ id: "x", printable: "?" });
  const editing = sut.snapshot().editing;
  press(sut, "ctrl+c");

  expect(editing).toMatchObject({ text: "fix the retry loop!?", discard: false });
  expect(sut.snapshot().editing).toMatchObject({ discard: true });
});

test("a key that closes the picker cancels an edit in the plain editor and goes to the vim editor", () => {
  const plain = makeSUT();
  const vim = makeSUT({ editorMode: "insert" });
  press(plain.sut, "alt+e");
  press(vim.sut, "alt+e");

  press(plain.sut, "escape");
  press(vim.sut, "escape");

  expect(plain.sut.snapshot().editing).toBeUndefined();
  expect(vim.editors.opened[0].messages).toEqual(["press escape"]);
});

test("ctrl+g hands the edit buffer to the user's editor and puts back what it returns, still unsaved", () => {
  const { sut, writer } = makeSUT();
  press(sut, "alt+e");
  sut.press({ id: "x", printable: "!" });

  const state = press(sut, "ctrl+g");
  const handed = sut.handoff();
  sut.returned(["fix the retry loop, from the editor"]);

  expect(state).toBe("external");
  expect(handed).toEqual(["fix the retry loop!"]);
  expect(sut.snapshot().editing?.text).toBe("fix the retry loop, from the editor");
  expect(writer.messages).toEqual([]);
});

test("an editor that could not run leaves the buffer, and no editor at all is told", () => {
  const { sut, notices } = makeSUT();
  press(sut, "alt+e", "ctrl+g");

  sut.returned([undefined]);
  sut.returned("no editor");

  expect(sut.snapshot().editing?.text).toBe("fix the retry loop");
  expect(notices.messages).toEqual(["noEditor"]);
});

test("while editing the hints are the edit keys, and cancel reads discard changes once it asks", () => {
  const { sut } = makeSUT();
  press(sut, "alt+e");
  const editing = sut.hints();
  sut.press({ id: "x", printable: "!" });

  press(sut, "ctrl+c");

  expect(editing).toEqual(EDIT_HINTS);
  expect(sut.hints()).toEqual([EDIT_HINTS[0], { ...EDIT_HINTS[1], does: "discard changes" }, EDIT_HINTS[2]]);
});

test("alt+e leaves a deleted draft alone", () => {
  const { sut, editors } = makeSUT();

  press(sut, "ctrl+x", "alt+e");

  expect(editors.messages).toEqual([]);
  expect(sut.snapshot().editing).toBeUndefined();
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

test("a pending delete that changed or was removed in the stash is told when the picker closes", () => {
  const { sut, notices } = makeSUT({ removed: { removed: 1 } });
  press(sut, "ctrl+x", "down", "ctrl+x");

  press(sut, "escape");

  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("a restored draft that changed or was removed in the stash is told", () => {
  const { sut, notices } = makeSUT({ chosen: "changed in stash" });

  press(sut, "enter");

  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("a restored draft and a pending delete that both changed in the stash are told once", () => {
  const { sut, notices } = makeSUT({ chosen: "changed in stash", removed: { removed: 0 } });
  press(sut, "ctrl+x", "down");

  press(sut, "enter");

  expect(notices.messages).toEqual(["draftNotRemovedAsSeen"]);
});

test("the picker reads the stash again only after the stash changed", () => {
  const byScope = { path: [NEWER] };
  const { sut, marker } = makeSUT({ byScope });
  texts(sut);
  byScope.path = [ELSEWHERE, NEWER];

  const unchanged = sut.refresh();
  const before = texts(sut);
  marker.value = 2;
  const changed = sut.refresh();

  expect([unchanged, before]).toEqual([false, ["fix the retry loop"]]);
  expect([changed, texts(sut)]).toEqual([true, ["plan the release", "fix the retry loop"]]);
});

test("the chosen draft stays chosen when a new draft arrives above it", () => {
  const byScope = { path: [NEWER, OLDER] };
  const { sut, marker } = makeSUT({ byScope });
  press(sut, "down");
  byScope.path = [ELSEWHERE, NEWER, OLDER];
  marker.value = 2;

  sut.refresh();

  expect(sut.snapshot().rows.find((row) => row.selected)?.text).toBe("write the readme");
});

test("once its only marked draft is gone from the stash, enter inserts the chosen draft", () => {
  const byScope = { path: [NEWER, OLDER] };
  const { sut, marker, drafts } = makeSUT({ byScope });
  press(sut, "down", "tab");
  byScope.path = [NEWER];
  marker.value = 2;
  sut.refresh();

  press(sut, "enter");

  expect(drafts.messages).toEqual(["insert 2"]);
});

test("the hints are the keys' hints", () => {
  const { sut } = makeSUT();

  expect(sut.hints()).toEqual(HINTS);
});

function makeSUT({
  scope = "path" as Scope,
  byScope = { path: [NEWER, OLDER] } as Partial<Record<Scope, Draft[]>>,
  removed = { removed: 1 } as RemoveResult,
  chosen = "removed" as ChosenOutcome,
  clock = new ClockStub(NOW) as Clock,
  previewShown = true,
  verdict = { admitted: true } as Verdict,
  updated = { updated: 1 } as UpdateResult,
  editorMode = "plain" as EditorMode,
} = {}) {
  const journal: string[] = [];
  const reader = new DraftReaderSpy((filter) => byScope[filter.kind] ?? []);
  const ranker = new DraftRankerSpy();
  const keys = new PickerKeysStub(COMMANDS, HINTS, EDIT_COMMANDS, EDIT_HINTS);
  const drafts = new DraftRestoreSpy("restored", journal, chosen);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed, journal, updated);
  const notices = new StashNoticesSpy();
  const memory = new PreviewMemorySpy(previewShown);
  const editors = new DraftEditorsSpy(editorMode);
  const admission = new AdmissionStub(verdict);
  const clipboard = new ClipboardSpy();
  const marker = new ChangeMarkerSpy(1);
  const sut = new OpenPickerModel(
    reader,
    ranker,
    keys,
    drafts,
    writer,
    notices,
    memory,
    editors,
    admission,
    clipboard,
    marker,
    clock,
    HOME,
    PLACE,
    scope,
  );
  trackForMemoryLeaks(sut, "OpenPickerModel");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(ranker, "DraftRankerSpy");
  trackForMemoryLeaks(clock, "Clock");
  trackForMemoryLeaks(keys, "PickerKeysStub");
  trackForMemoryLeaks(drafts, "DraftRestoreSpy");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  trackForMemoryLeaks(memory, "PreviewMemorySpy");
  trackForMemoryLeaks(editors, "DraftEditorsSpy");
  trackForMemoryLeaks(admission, "AdmissionStub");
  trackForMemoryLeaks(clipboard, "ClipboardSpy");
  trackForMemoryLeaks(marker, "ChangeMarkerSpy");
  return { sut, journal, reader, ranker, drafts, writer, notices, memory, editors, clipboard, marker };
}
