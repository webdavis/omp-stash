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

test("a shortcut names exactly one key after its modifiers", () => {
  expect(["", "  ", "ctrl+", "alt+s alt+d"].map(isShortcutName)).toEqual([false, false, false, false]);
});

test("a shortcut names each modifier at most once", () => {
  expect(isShortcutName("alt+alt+s")).toBe(false);
});

test("a shortcut's modifiers are ctrl, alt, shift and super", () => {
  expect(isShortcutName("hyper+s")).toBe(false);
});

test("a shortcut is spelled in the case of omp's key ids: lower case, with pageUp and pageDown in camel case", () => {
  expect(["Alt+s", "alt+S", "ctrl+pageup"].map(isShortcutName)).toEqual([false, false, false]);
});
