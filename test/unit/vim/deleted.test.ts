import { expect, test } from "bun:test";
import { deleted } from "../../../src/vim/deleted.ts";
import { registerNamed } from "../../../src/vim/registers.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test("a delete within lines removes the range, leaves the cursor at its start and keeps the text", () => {
  const next = deleted(editOf("retry the\nloop", 9), {
    kind: "delete",
    from: { line: 0, col: 6 },
    to: { line: 1, col: 1 },
    linewise: false,
    insert: false,
  });

  expect(draftOf(next)).toEqual({ text: "retry oop", cursor: 6 });
  expect(registerNamed(next.registers, undefined)).toEqual({ text: "the\nl", linewise: false });
  expect(next.history.undo).toEqual([{ text: "retry the\nloop", cursor: 9 }]);
});

test("a delete of nothing changes nothing", () => {
  const edit = editOf("retry", 2);

  const next = deleted(edit, {
    kind: "delete",
    from: { line: 0, col: 2 },
    to: { line: 0, col: 2 },
    linewise: false,
    insert: false,
  });

  expect(next).toBe(edit);
});

test("deleting whole lines lands on the next line's first non-blank", () => {
  const next = deleted(editOf("one\ntwo\n  three", 0), {
    kind: "delete",
    from: { line: 0, col: 0 },
    to: { line: 1, col: 0 },
    linewise: true,
    insert: false,
  });

  expect(draftOf(next)).toEqual({ text: "  three", cursor: 2 });
  expect(registerNamed(next.registers, "1")).toEqual({ text: "one\ntwo", linewise: true });
});

test("deleting every line leaves one empty line", () => {
  const next = deleted(editOf("one", 0), {
    kind: "delete",
    from: { line: 0, col: 0 },
    to: { line: 0, col: 0 },
    linewise: true,
    insert: false,
  });

  expect(draftOf(next)).toEqual({ text: "", cursor: 0 });
});

test("changing whole lines leaves one empty line to type into", () => {
  const next = deleted(editOf("one\n  two\nthree", 5), {
    kind: "delete",
    from: { line: 1, col: 0 },
    to: { line: 1, col: 0 },
    linewise: true,
    insert: true,
  });

  expect(draftOf(next)).toEqual({ text: "one\n\nthree", cursor: 4 });
});
