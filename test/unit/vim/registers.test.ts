import { expect, test } from "bun:test";
import { clipboardLoaded, NO_REGISTERS, registerNamed, stored } from "../../../src/vim/registers.ts";

test("a yank fills the unnamed register and register 0", () => {
  const registers = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true });

  expect(registerNamed(registers, undefined)).toEqual({ text: "loop", linewise: false });
  expect(registerNamed(registers, '"')).toEqual({ text: "loop", linewise: false });
  expect(registerNamed(registers, "0")).toEqual({ text: "loop", linewise: false });
});

test("a delete within a line goes to the small delete register and leaves register 0", () => {
  const yanked = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true });

  const registers = stored(yanked, { text: "try", linewise: false, yank: false });

  expect(registerNamed(registers, "-")).toEqual({ text: "try", linewise: false });
  expect(registerNamed(registers, "0")).toEqual({ text: "loop", linewise: false });
  expect(registerNamed(registers, undefined)).toEqual({ text: "try", linewise: false });
});

test("deleted lines go to register 1 and push the older ones up a number", () => {
  const first = stored(NO_REGISTERS, { text: "one", linewise: true, yank: false });

  const registers = stored(first, { text: "two", linewise: true, yank: false });

  expect(registerNamed(registers, "1")).toEqual({ text: "two", linewise: true });
  expect(registerNamed(registers, "2")).toEqual({ text: "one", linewise: true });
});

test("a lettered register keeps its text, and its capital letter appends to it", () => {
  const first = stored(NO_REGISTERS, { text: "retry", linewise: false, yank: true, name: "a" });

  const registers = stored(first, { text: " loop", linewise: false, yank: true, name: "A" });

  expect(registerNamed(registers, "a")).toEqual({ text: "retry loop", linewise: false });
  expect(registerNamed(registers, "A")).toEqual({ text: "retry loop", linewise: false });
  expect(registerNamed(registers, undefined)).toEqual({ text: "retry loop", linewise: false });
});

test("appending lines to a register keeps each part on its own line", () => {
  const first = stored(NO_REGISTERS, { text: "retry", linewise: false, yank: true, name: "a" });

  const registers = stored(first, { text: "loop", linewise: true, yank: true, name: "A" });

  expect(registerNamed(registers, "a")).toEqual({ text: "retry\nloop", linewise: true });
});

test("the black hole register keeps nothing and leaves the others alone", () => {
  const yanked = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true });

  const registers = stored(yanked, { text: "try", linewise: false, yank: false, name: "_" });

  expect(registers).toBe(yanked);
});

test('"+ and "* each keep their own text, and fill the unnamed register too', () => {
  const plus = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true, name: "+" });

  const registers = stored(plus, { text: "retry", linewise: true, yank: true, name: "*" });

  expect(registerNamed(registers, "+")).toEqual({ text: "loop", linewise: false });
  expect(registerNamed(registers, "*")).toEqual({ text: "retry", linewise: true });
  expect(registerNamed(registers, undefined)).toEqual({ text: "retry", linewise: true });
  expect(registerNamed(registers, "0")).toBeUndefined();
});

test("the clipboard's text loads into its register alone, as lines when it ends with a line break", () => {
  const yanked = stored(NO_REGISTERS, { text: "loop", linewise: false, yank: true });

  const registers = clipboardLoaded(clipboardLoaded(yanked, "+", "retry"), "*", "one\ntwo\n");

  expect(registerNamed(registers, "+")).toEqual({ text: "retry", linewise: false });
  expect(registerNamed(registers, "*")).toEqual({ text: "one\ntwo", linewise: true });
  expect(registerNamed(registers, undefined)).toEqual({ text: "loop", linewise: false });
});

test("a register never written, or a name vim has no register for, is empty", () => {
  expect(registerNamed(NO_REGISTERS, "b")).toBeUndefined();
  expect(registerNamed(NO_REGISTERS, "%")).toBeUndefined();
});
