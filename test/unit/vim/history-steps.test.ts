import { expect, test } from "bun:test";
import { redoneTimes, undoneTimes } from "../../../src/vim/history-steps.ts";
import { changed } from "../../../src/vim/vim-edit.ts";
import { linesOf } from "../../../src/vim/vim-lines.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

function twoChanges() {
  const first = changed(editOf("one two three", 4), linesOf("one three", 4));
  return changed({ ...first, undoTaken: false }, linesOf("one ", 3));
}

test("u with a count steps back that many changes", () => {
  const next = undoneTimes({ ...twoChanges(), undoTaken: false, revised: false }, 2);

  expect(draftOf(next)).toEqual({ text: "one two three", cursor: 4 });
  expect(next.revised).toBe(true);
});

test("ctrl+r steps forward again, and stops where nothing was undone", () => {
  const undone = undoneTimes(twoChanges(), 2);

  const next = redoneTimes(undone, 5);

  expect(draftOf(next)).toEqual({ text: "one ", cursor: 4 });
  expect(next.history.redo).toEqual([]);
});

test("u with nothing to undo changes nothing", () => {
  const edit = editOf("one", 0);

  expect(undoneTimes(edit, 1)).toBe(edit);
});
