import { expect, test } from "bun:test";
import { overwriteTakenBack, overwritten } from "../../../src/vim/overwrite.ts";
import { linesOf } from "../../../src/vim/vim-lines.ts";

test("replace mode overwrites the character under the cursor and moves past it", () => {
  expect(overwritten(linesOf("retry", 1), "a")).toEqual({
    buffer: { lines: ["ratry"], cursorLine: 0, cursorCol: 2 },
    overwrite: { line: 0, col: 1, removed: "e", text: "a" },
  });
});

test("replace mode at a line's end adds the character", () => {
  expect(overwritten(linesOf("re", 2), "t").buffer.lines).toEqual(["ret"]);
});

test("an overwrite taken back puts back the character it replaced", () => {
  const { buffer, overwrite } = overwritten(linesOf("retry", 1), "a");

  expect(overwriteTakenBack(buffer, overwrite)).toEqual({ lines: ["retry"], cursorLine: 0, cursorCol: 1 });
});

test("an overwrite cannot be taken back once its text is gone, or from elsewhere", () => {
  const { overwrite } = overwritten(linesOf("retry", 1), "a");

  expect(overwriteTakenBack(linesOf("retry", 2), overwrite)).toBe("gone");
  expect(overwriteTakenBack(linesOf("ratry", 4), overwrite)).toBe("elsewhere");
});
