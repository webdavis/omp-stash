import { expect, test } from "bun:test";
import { spanReplaced } from "../../../src/vim/span-replaced.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test("r replaces the characters vim names and rests on the last new one", () => {
  const next = spanReplaced(editOf("retry", 1), {
    kind: "replace",
    from: { line: 0, col: 1 },
    to: { line: 0, col: 3 },
    text: "xx",
  });

  expect(draftOf(next)).toEqual({ text: "rxxry", cursor: 2 });
  expect(next.history.undo).toEqual([{ text: "retry", cursor: 1 }]);
});
