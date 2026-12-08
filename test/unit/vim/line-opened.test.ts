import { expect, test } from "bun:test";
import { lineOpened } from "../../../src/vim/line-opened.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test("o opens an empty line below the cursor's line and moves there", () => {
  expect(draftOf(lineOpened(editOf("one\ntwo", 1), true))).toEqual({ text: "one\n\ntwo", cursor: 4 });
});

test("O opens an empty line above the cursor's line and moves there", () => {
  const next = lineOpened(editOf("one\ntwo", 5), false);

  expect(draftOf(next)).toEqual({ text: "one\n\ntwo", cursor: 4 });
  expect(next.history.undo).toEqual([{ text: "one\ntwo", cursor: 5 }]);
});
