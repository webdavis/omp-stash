import { expect, test } from "bun:test";
import { isShortcutName } from "../../src/shortcut-name.ts";

test("a shortcut may name a key by an alias omp knows", () => {
  expect(["alt+return", "esc"].map(isShortcutName)).toEqual([true, true]);
});
