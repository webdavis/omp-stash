import { expect, test } from "bun:test";
import { indented } from "../../../src/vim/indented.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test(">> shifts lines right by two spaces, a tab-indented line by a tab, and leaves empty lines", () => {
  const next = indented(editOf("one\n\n\ttwo", 5), { kind: "indent", fromLine: 0, toLine: 2, out: false });

  expect(draftOf(next)).toEqual({ text: "  one\n\n\t\ttwo", cursor: 2 });
  expect(next.history.undo).toEqual([{ text: "one\n\n\ttwo", cursor: 0 }]);
});

test("<< shifts lines left by up to two spaces or one tab", () => {
  const next = indented(editOf("   one\n\ttwo\nthree", 0), { kind: "indent", fromLine: 0, toLine: 2, out: true });

  expect(draftOf(next)).toEqual({ text: " one\ntwo\nthree", cursor: 1 });
});

test("<< on lines with no indent only moves to the first non-blank", () => {
  const next = indented(editOf("one", 2), { kind: "indent", fromLine: 0, toLine: 0, out: true });

  expect(draftOf(next)).toEqual({ text: "one", cursor: 0 });
  expect(next.revised).toBe(false);
});
