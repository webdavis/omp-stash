import { expect, test } from "bun:test";
import type { Draft } from "../../../src/draft/draft.ts";
import type { Ranked } from "../../../src/picker/draft-ranker.ts";
import type { PickerSnapshot } from "../../../src/picker/picker.ts";
import {
  lastDeleteUndone,
  pickerSnapshotOf,
  pickerStateFor,
  queryEdited,
  queryTyped,
  scopeCycled,
  selectedDeleted,
  selectedDraft,
  selectionMoved,
  type PickerList,
  type PickerState,
} from "../../../src/picker/picker-state.ts";

const NOW = new Date(2026, 0, 10, 12, 0);
const NEWER: Draft = {
  id: 2,
  text: "fix the retry loop",
  stashedAt: new Date(NOW.getTime() - 4 * 60_000),
  origin: { path: "/work/a" },
};
const OLDER: Draft = { id: 1, text: "write the readme", origin: { path: "/work/a" } };
const ELSEWHERE: Draft = { id: 3, text: "plan the release", origin: { path: "/work/b" } };
const ROWS = [NEWER, OLDER];
const START = pickerStateFor("path");
const BACKSPACE = { to: "left", cut: true } as const;
const COUNTS: PickerSnapshot["scopes"] = [
  { scope: "path", count: 2 },
  { scope: "project", count: 3 },
  { scope: "all", count: 4 },
];

function listOf(drafts: Draft[]): PickerList {
  return { drafts, scopes: COUNTS };
}

function rankedOf(drafts: Draft[]): Ranked[] {
  return drafts.map((draft) => ({ draft, hits: [] }));
}

function selection(state: PickerState, rows: Draft[]): boolean[] {
  return pickerSnapshotOf(state, listOf(rows), rankedOf(rows), NOW, "/work").rows.map((row) => row.selected);
}

function deletedRows(state: PickerState, rows: Draft[]): boolean[] {
  return pickerSnapshotOf(state, listOf(rows), rankedOf(rows), NOW, "/work").rows.map((row) => row.deleted === true);
}

test("the snapshot shows the scope, the query, the rows and the selection", () => {
  const snapshot = pickerSnapshotOf(START, listOf([NEWER]), rankedOf([NEWER]), NOW, "/work");

  expect(snapshot).toEqual({
    scope: "path",
    query: "",
    cursor: 0,
    empty: undefined,
    scopes: COUNTS,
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

test("the preview shows the chosen draft with its matches, age, project, branch and folder", () => {
  const draft: Draft = {
    ...OLDER,
    stashedAt: new Date(NOW.getTime() - 2 * 60_000),
    origin: { path: "/work/app/src", project: { root: "/work/app", name: "app", branch: "main" } },
  };
  const moved = selectionMoved(START, 1, [NEWER, draft]);

  const snapshot = pickerSnapshotOf(
    moved,
    listOf([NEWER, draft]),
    [...rankedOf([NEWER]), { draft, hits: [1] }],
    NOW,
    "/work",
  );

  expect(snapshot.preview).toEqual({
    text: "write the readme",
    hits: [1],
    age: "2m",
    place: "app",
    branch: "main",
    path: "~/app/src",
    time: "today 11:58",
    scroll: 0,
    raw: false,
  });
});

test("a draft without a folder shows no folder in the preview", () => {
  const draft: Draft = { ...OLDER, origin: {} };

  const snapshot = pickerSnapshotOf(START, listOf([draft]), rankedOf([draft]), NOW, "/work");

  expect(snapshot.preview?.path).toBe("");
});

test("a hidden preview is not in the snapshot", () => {
  const snapshot = pickerSnapshotOf(pickerStateFor("path", false), listOf(ROWS), rankedOf(ROWS), NOW, "/work");

  expect(snapshot.preview).toBeUndefined();
});

test("a row whose first match lies below its first line shows that line", () => {
  const draft: Draft = { ...OLDER, text: "write the readme\nthen fix it" };

  const snapshot = pickerSnapshotOf(START, listOf([draft]), [{ draft, hits: [22, 23, 24] }], NOW, "/work");

  expect(snapshot.rows[0].line).toEqual({ number: 2, text: "then fix it", hits: [5, 6, 7] });
});

test("the snapshot counts the scope's drafts before the filter", () => {
  const snapshot = pickerSnapshotOf(queryTyped(START, "fix"), listOf(ROWS), rankedOf([NEWER]), NOW, "/work");

  expect(snapshot.total).toBe(2);
});

test("each row carries the offsets of its text that the filter matched", () => {
  const snapshot = pickerSnapshotOf(queryTyped(START, "fx"), listOf(ROWS), [{ draft: NEWER, hits: [0, 2] }], NOW, "/");

  expect(snapshot.rows[0].hits).toEqual([0, 2]);
});

test("the selection starts on the first row", () => {
  expect(selection(START, ROWS)).toEqual([true, false]);
});

test("moving down selects the next row", () => {
  const moved = selectionMoved(START, 1, ROWS);

  expect(selection(moved, ROWS)).toEqual([false, true]);
});

test("moving up selects the previous row", () => {
  const moved = selectionMoved(selectionMoved(START, 1, ROWS), -1, ROWS);

  expect(selection(moved, ROWS)).toEqual([true, false]);
});

test("the selection stops at the last row", () => {
  const moved = selectionMoved(selectionMoved(START, 1, ROWS), 1, ROWS);

  expect(selection(moved, ROWS)).toEqual([false, true]);
});

test("the selection stops at the first row", () => {
  const moved = selectionMoved(START, -1, ROWS);

  expect(selection(moved, ROWS)).toEqual([true, false]);
});

test("the selected draft is the one on the selected row", () => {
  const moved = selectionMoved(START, 1, ROWS);

  expect(selectedDraft(moved, ROWS)).toBe(OLDER);
});

test("there is no selected draft without rows", () => {
  expect(selectedDraft(START, [])).toBeUndefined();
});

test("typing adds to the query", () => {
  const typed = queryTyped(queryTyped(START, "re"), "try");

  expect(typed.query).toBe("retry");
});

test("backspace removes the query's last character", () => {
  const shortened = queryEdited(queryTyped(START, "zz"), BACKSPACE);

  expect(shortened.query).toBe("z");
});

test("backspace removes an emoji outside the basic plane whole", () => {
  const shortened = queryEdited(queryTyped(START, "fix😀"), BACKSPACE);

  expect(shortened.query).toBe("fix");
});

test("backspace removes a joined emoji whole", () => {
  const shortened = queryEdited(queryTyped(START, "fix👨‍👩‍👧"), BACKSPACE);

  expect(shortened.query).toBe("fix");
});

test("backspace leaves an empty query empty", () => {
  expect(queryEdited(START, BACKSPACE).query).toBe("");
});

test("the selection returns to the first row when the query changes", () => {
  const typed = queryTyped(selectionMoved(START, 1, ROWS), "e");

  expect(selection(typed, ROWS)).toEqual([true, false]);
});

test("the selection returns to the first row when backspace shortens the query", () => {
  const shortened = queryEdited(selectionMoved(queryTyped(START, "e"), 1, ROWS), BACKSPACE);

  expect(selection(shortened, ROWS)).toEqual([true, false]);
});

test("the snapshot shows where the query's cursor is", () => {
  const moved = queryEdited(queryTyped(START, "ab"), { to: "left" });

  const snapshot = pickerSnapshotOf(moved, listOf(ROWS), rankedOf(ROWS), NOW, "/work");

  expect(snapshot.cursor).toBe(1);
});

test("the selection stays when an edit only moves the query's cursor", () => {
  const moved = queryEdited(selectionMoved(queryTyped(START, "e"), 1, ROWS), { to: "left" });

  expect(selection(moved, ROWS)).toEqual([false, true]);
});

test("cycling the scope moves to the next scope", () => {
  expect(scopeCycled(START).scope).toBe("project");
});

test("the selection returns to the first row when the scope changes", () => {
  const rows = [NEWER, OLDER, ELSEWHERE];

  const cycled = scopeCycled(selectionMoved(START, 1, rows));

  expect(selection(cycled, rows)).toEqual([true, false, false]);
});

test("delete keeps the selected draft's row and marks it deleted", () => {
  const deleted = selectedDeleted(START, ROWS);

  expect(deletedRows(deleted, ROWS)).toEqual([true, false]);
});

test("delete with no rows changes nothing", () => {
  expect(selectedDeleted(START, [])).toBe(START);
});

test("the selection stays on the row of the draft it deleted", () => {
  const deleted = selectedDeleted(selectionMoved(START, 1, ROWS), ROWS);

  expect(selection(deleted, ROWS)).toEqual([false, true]);
});

test("undo brings the last delete back", () => {
  const undone = lastDeleteUndone(selectedDeleted(START, ROWS));

  expect(deletedRows(undone, ROWS)).toEqual([false, false]);
});

test("undo brings deletes back newest first", () => {
  const once = selectedDeleted(START, ROWS);
  const twice = selectedDeleted(selectionMoved(once, 1, ROWS), ROWS);

  const undone = lastDeleteUndone(twice);

  expect(deletedRows(undone, ROWS)).toEqual([true, false]);
  expect(undone.deleted).toEqual([NEWER]);
});

test("undo with nothing deleted changes nothing", () => {
  const undone = lastDeleteUndone(START);

  expect(deletedRows(undone, ROWS)).toEqual([false, false]);
});

test("an empty scope reports nothing stashed", () => {
  const { rows, empty } = pickerSnapshotOf(START, listOf([]), rankedOf([]), NOW, "/work");

  expect(rows).toEqual([]);
  expect(empty).toBe("nothing stashed");
});

test("a query with no match reports no match", () => {
  const { rows, empty } = pickerSnapshotOf(queryTyped(START, "zzz"), listOf(ROWS), rankedOf([]), NOW, "/work");

  expect(rows).toEqual([]);
  expect(empty).toBe("no match");
});
