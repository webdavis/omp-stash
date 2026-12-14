import { expect, test } from "bun:test";
import { NO_REGISTERS, registerNamed, stored } from "../../../src/vim/registers.ts";
import { selectionPut } from "../../../src/vim/selection-put.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

const word = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true });

test("p over a selection puts the register in its place and keeps the replaced text", () => {
  const next = selectionPut(editOf("retry the end", 8, word), {
    kind: "visualPut",
    from: { line: 0, col: 6 },
    to: { line: 0, col: 9 },
    linewise: false,
    keepRegister: false,
  });

  expect(draftOf(next)).toEqual({ text: "retry loop end", cursor: 9 });
  expect(registerNamed(next.registers, undefined)).toEqual({ text: "the", linewise: false });
  expect(next.history.undo).toEqual([{ text: "retry the end", cursor: 6 }]);
});

test("P over a selection keeps the register as it was", () => {
  const next = selectionPut(editOf("retry the end", 6, word), {
    kind: "visualPut",
    from: { line: 0, col: 6 },
    to: { line: 0, col: 9 },
    linewise: false,
    keepRegister: true,
  });

  expect(registerNamed(next.registers, undefined)).toEqual({ text: "loop", linewise: false });
});

test("p over selected lines puts the register's text as those lines", () => {
  const next = selectionPut(editOf("one\ntwo\nthree", 0, word), {
    kind: "visualPut",
    from: { line: 0, col: 0 },
    to: { line: 1, col: 3 },
    linewise: true,
    keepRegister: false,
  });

  expect(draftOf(next)).toEqual({ text: "loop\nthree", cursor: 0 });
  expect(registerNamed(next.registers, undefined)).toEqual({ text: "one\ntwo", linewise: true });
});

test("lines put over a selection within a line go on their own lines", () => {
  const registers = stored(NO_REGISTERS, { text: "loop", linewise: true, yank: true });

  const next = selectionPut(editOf("retry the end", 6, registers), {
    kind: "visualPut",
    from: { line: 0, col: 6 },
    to: { line: 0, col: 9 },
    linewise: false,
    keepRegister: false,
  });

  expect(draftOf(next)).toEqual({ text: "retry \nloop\n end", cursor: 7 });
});
