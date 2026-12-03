import { expect, test } from "bun:test";
import { shortcutChord } from "../../../src/settings/shortcut-chord.ts";

test("a chord lists its modifiers in the order ctrl, alt, shift, super", () => {
  expect(["shift+super+alt+ctrl+z", "ctrl+alt+shift+super+z"].map(shortcutChord)).toEqual([
    "ctrl+alt+shift+super+z",
    "ctrl+alt+shift+super+z",
  ]);
});
