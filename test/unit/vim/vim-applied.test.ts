import { expect, test } from "bun:test";
import { applied } from "../../../src/vim/vim-applied.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

const normal = { mode: "normal", lastInsert: null } as const;

test("vim's commands apply to the draft one after another", () => {
  const next = applied(
    editOf("retry the loop", 0),
    [
      { kind: "move", to: { line: 0, col: 6 } },
      { kind: "delete", from: { line: 0, col: 6 }, to: { line: 0, col: 10 }, linewise: false, insert: false },
    ],
    normal,
  );

  expect(draftOf(next)).toEqual({ text: "retry loop", cursor: 6 });
});

test("after the commands, a normal mode cursor rests on a character", () => {
  const next = applied(editOf("retry", 0), [{ kind: "move", to: { line: 0, col: 5 } }], normal);

  expect(draftOf(next).cursor).toBe(4);
});

test("a counted insert reads the insert that just ended", () => {
  const next = applied(editOf("ab", 2), [{ kind: "insertRepeat", times: 1, newline: false }], {
    mode: "normal",
    lastInsert: { deleteBefore: 0, deleteAfter: 0, text: "ab" },
  });

  expect(draftOf(next)).toEqual({ text: "abab", cursor: 3 });
});

test("history search, the command line and history steps leave the draft alone", () => {
  const edit = editOf("retry", 2);

  const next = applied(
    edit,
    [
      { kind: "historySearch" },
      { kind: "commandLine" },
      { kind: "historyStep", older: true, count: 1 },
      { kind: "mode", mode: "normal" },
    ],
    normal,
  );

  expect(next).toEqual(edit);
});
