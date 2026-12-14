import { expect, test } from "bun:test";
import { insertRepeated, retyped } from "../../../src/vim/retyped.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test(". types an insert's text again at the cursor and steps back onto its last character", () => {
  const next = retyped(editOf("ab", 1), {
    kind: "retype",
    record: { deleteBefore: 0, deleteAfter: 0, text: "xy" },
    times: 2,
    newline: false,
    overwrite: false,
  });

  expect(draftOf(next)).toEqual({ text: "axyxyb", cursor: 4 });
  expect(next.history.undo).toEqual([{ text: "ab", cursor: 1 }]);
});

test(". deletes what the insert deleted around its start", () => {
  const next = retyped(editOf("abcd", 2), {
    kind: "retype",
    record: { deleteBefore: 1, deleteAfter: 1, text: "X" },
    times: 1,
    newline: false,
    overwrite: false,
  });

  expect(draftOf(next)).toEqual({ text: "aXd", cursor: 1 });
});

test(". after o opens a new line for each copy after the first", () => {
  const next = retyped(editOf("one\n", 4), {
    kind: "retype",
    record: { deleteBefore: 0, deleteAfter: 0, text: "hi" },
    times: 2,
    newline: true,
    overwrite: false,
  });

  expect(draftOf(next)).toEqual({ text: "one\nhi\nhi", cursor: 8 });
});

test(". after R overwrites again, a line break splitting the line", () => {
  const next = retyped(editOf("abcdef", 1), {
    kind: "retype",
    record: { deleteBefore: 0, deleteAfter: 0, text: "x\ny" },
    times: 1,
    newline: false,
    overwrite: true,
  });

  expect(draftOf(next)).toEqual({ text: "ax\nydef", cursor: 3 });
});

test("escape after a counted insert types its text the remaining times", () => {
  const next = insertRepeated(
    editOf("ab", 2),
    { kind: "insertRepeat", times: 2, newline: false },
    {
      deleteBefore: 0,
      deleteAfter: 0,
      text: "ab",
    },
  );

  expect(draftOf(next)).toEqual({ text: "ababab", cursor: 5 });
});

test("escape after a counted o types each copy on a new line", () => {
  const next = insertRepeated(
    editOf("hi", 2),
    { kind: "insertRepeat", times: 1, newline: true },
    {
      deleteBefore: 0,
      deleteAfter: 0,
      text: "hi",
    },
  );

  expect(draftOf(next)).toEqual({ text: "hi\nhi", cursor: 4 });
});
