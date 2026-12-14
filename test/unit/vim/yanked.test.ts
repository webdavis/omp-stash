import { expect, test } from "bun:test";
import { registerNamed } from "../../../src/vim/registers.ts";
import { yanked } from "../../../src/vim/yanked.ts";
import { editOf } from "../../helpers/vim-edits.ts";

test("a yank copies the range into the register it names and leaves the draft", () => {
  const edit = editOf("retry the loop", 0);

  const next = yanked(edit, {
    kind: "yank",
    from: { line: 0, col: 6 },
    to: { line: 0, col: 9 },
    linewise: false,
    register: "a",
  });

  expect(registerNamed(next.registers, "a")).toEqual({ text: "the", linewise: false });
  expect(next.buffer).toBe(edit.buffer);
  expect(next.revised).toBe(false);
});

test("a yank of whole lines copies them as lines", () => {
  const next = yanked(editOf("retry\nloop", 0), {
    kind: "yank",
    from: { line: 0, col: 0 },
    to: { line: 1, col: 0 },
    linewise: true,
  });

  expect(registerNamed(next.registers, undefined)).toEqual({ text: "retry\nloop", linewise: true });
});

test("an empty yank within a line keeps the register as it was", () => {
  const edit = editOf("retry", 2);

  const next = yanked(edit, { kind: "yank", from: { line: 0, col: 2 }, to: { line: 0, col: 2 }, linewise: false });

  expect(next).toBe(edit);
});
