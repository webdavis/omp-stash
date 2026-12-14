import { expect, test } from "bun:test";
import { changed } from "../../../src/vim/vim-edit.ts";
import { linesOf } from "../../../src/vim/vim-lines.ts";
import { editOf } from "../../helpers/vim-edits.ts";

test("the first change of a key takes an undo step of the draft before it", () => {
  const edit = editOf("retry", 2);

  const next = changed(edit, linesOf("rery", 2));

  expect(next.history.undo).toEqual([{ text: "retry", cursor: 2 }]);
  expect(next).toMatchObject({ undoTaken: true, revised: true });
});

test("later changes of the same key take no more undo steps", () => {
  const edit = changed(editOf("retry", 2), linesOf("rery", 2));

  const next = changed(edit, linesOf("rey", 2));

  expect(next.history.undo).toHaveLength(1);
});
