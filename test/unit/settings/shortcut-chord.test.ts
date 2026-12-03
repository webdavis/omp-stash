import { expect, test } from "bun:test";
import { shortcutChord } from "../../../src/settings/shortcut-chord.ts";

test("a chord lists its modifiers in the order ctrl, alt, shift, super", () => {
  expect(["shift+super+alt+ctrl+z", "ctrl+alt+shift+super+z"].map(shortcutChord)).toEqual([
    "ctrl+alt+shift+super+z",
    "ctrl+alt+shift+super+z",
  ]);
});

test("a chord names its key by omp's name for it, not by an alias", () => {
  expect(["alt+return", "esc", "ctrl+pageup", "shift+pagedown"].map(shortcutChord)).toEqual([
    "alt+enter",
    "escape",
    "ctrl+pageUp",
    "shift+pageDown",
  ]);
});

test("shift alone on a symbol that shift types names the symbol, as omp's key press does", () => {
  expect(["shift+?", "?", "shift+_", "_"].map(shortcutChord)).toEqual(["?", "?", "_", "_"]);
});

test("shift on a letter stays in the chord", () => {
  expect(["shift+a", "a"].map(shortcutChord)).toEqual(["shift+a", "a"]);
});
