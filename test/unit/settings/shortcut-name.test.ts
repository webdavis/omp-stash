import { expect, test } from "bun:test";
import { isShortcutName } from "../../../src/settings/shortcut-name.ts";

test("a shortcut may name a key by an alias omp knows", () => {
  expect(["alt+return", "esc"].map(isShortcutName)).toEqual([true, true]);
});

test("a shortcut whose key is a control character is not one omp accepts", () => {
  expect(isShortcutName("ctrl+\u0000")).toBe(false);
});

test("a shortcut whose key omp has no name for is not one omp accepts", () => {
  expect(["alt+f36", "f12"].map(isShortcutName)).toEqual([false, true]);
});

test("a shortcut may name any function key omp's decoder emits, up to f35", () => {
  expect(["alt+f13", "f35"].map(isShortcutName)).toEqual([true, true]);
});

test("a shortcut may name the double quote, a printable key omp's decoder emits", () => {
  expect(['"', 'alt+"'].map(isShortcutName)).toEqual([true, true]);
});

test("a shortcut may name a printable character beyond ASCII, as omp's decoder emits it", () => {
  expect(["é", "ctrl+é"].map(isShortcutName)).toEqual([true, true]);
});
