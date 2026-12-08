import { expect, test } from "bun:test";
import { pasted } from "../../../src/vim/pasted.ts";
import { NO_REGISTERS, stored } from "../../../src/vim/registers.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

const words = stored(NO_REGISTERS, { text: "ab", linewise: false, yank: true });
const lines = stored(NO_REGISTERS, { text: "  one\ntwo", linewise: true, yank: true });

test("p puts the text after the cursor and rests on its last character", () => {
  const next = pasted(editOf("xyz", 0, words), { kind: "paste", after: true, count: 1, cursorAfter: false });

  expect(draftOf(next)).toEqual({ text: "xabyz", cursor: 2 });
  expect(next.history.undo).toEqual([{ text: "xyz", cursor: 0 }]);
});

test("P with a count puts the text that many times before the cursor", () => {
  const next = pasted(editOf("xyz", 1, words), { kind: "paste", after: false, count: 2, cursorAfter: false });

  expect(draftOf(next)).toEqual({ text: "xababyz", cursor: 4 });
});

test("text with a line break put in a line leaves the cursor at its start", () => {
  const registers = stored(NO_REGISTERS, { text: "a\nb", linewise: false, yank: true });

  const next = pasted(editOf("xyz", 0, registers), { kind: "paste", after: true, count: 1, cursorAfter: false });

  expect(draftOf(next)).toEqual({ text: "xa\nbyz", cursor: 1 });
});

test("p puts lines below the cursor's line, on the first non-blank", () => {
  const next = pasted(editOf("xyz\nend", 1, lines), { kind: "paste", after: true, count: 1, cursorAfter: false });

  expect(draftOf(next)).toEqual({ text: "xyz\n  one\ntwo\nend", cursor: 6 });
});

test("P puts lines above the cursor's line", () => {
  const next = pasted(editOf("xyz", 1, lines), { kind: "paste", after: false, count: 2, cursorAfter: false });

  expect(draftOf(next)).toEqual({ text: "  one\ntwo\n  one\ntwo\nxyz", cursor: 2 });
});

test("gp leaves the cursor just after the put text", () => {
  expect(draftOf(pasted(editOf("xyz", 0, words), { kind: "paste", after: true, count: 1, cursorAfter: true }))).toEqual(
    {
      text: "xabyz",
      cursor: 3,
    },
  );
  expect(
    draftOf(pasted(editOf("xyz\nend", 0, lines), { kind: "paste", after: true, count: 1, cursorAfter: true })),
  ).toEqual({
    text: "xyz\n  one\ntwo\nend",
    cursor: 14,
  });
});

test("an empty register puts nothing", () => {
  const edit = editOf("xyz", 0);

  expect(pasted(edit, { kind: "paste", after: true, count: 1, cursorAfter: false, register: "q" })).toBe(edit);
});
