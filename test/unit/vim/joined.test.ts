import { expect, test } from "bun:test";
import { joined } from "../../../src/vim/joined.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test("J joins the next line with one space, trims its indent and rests on the seam", () => {
  const next = joined(editOf("retry\n   the loop\nend", 0), { kind: "join", fromLine: 0, lines: 2, spaces: true });

  expect(draftOf(next)).toEqual({ text: "retry the loop\nend", cursor: 5 });
});

test("J puts two spaces after a sentence, none before ) and none after a blank", () => {
  const next = joined(editOf("stop.\nnow \n)", 0), { kind: "join", fromLine: 0, lines: 3, spaces: true });

  expect(draftOf(next)).toEqual({ text: "stop.  now )", cursor: 11 });
});

test("gJ joins lines as they are", () => {
  const next = joined(editOf("retry\n  loop", 0), { kind: "join", fromLine: 0, lines: 2, spaces: false });

  expect(draftOf(next).text).toBe("retry  loop");
});

test("J on the last line changes nothing", () => {
  const edit = editOf("retry", 0);

  expect(joined(edit, { kind: "join", fromLine: 0, lines: 2, spaces: true })).toBe(edit);
});
