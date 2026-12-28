import { expect, test } from "bun:test";
import { keyLabelOf, keyPairLabelOf } from "../../../src/picker/key-label.ts";

test("a key shows with a hyphen between its parts", () => {
  expect(keyLabelOf("ctrl+shift+x")).toBe("ctrl-shift-x");
});

test("a setting shows its first key", () => {
  expect(keyLabelOf("ctrl+x ctrl+d")).toBe("ctrl-x");
});

test("the arrow keys show as arrows", () => {
  expect(["up", "down", "alt+left", "right"].map(keyLabelOf)).toEqual(["↑", "↓", "alt-←", "→"]);
});

test("escape shows as esc", () => {
  expect(keyLabelOf("escape ctrl+c")).toBe("esc");
});

test("the minus key shows as minus", () => {
  expect(keyLabelOf("ctrl+- ctrl+_")).toBe("ctrl-minus");
});

test("a pair of keys shows both, split by a slash", () => {
  expect(keyPairLabelOf("up ctrl+p", "down ctrl+n")).toBe("↑/↓");
});

test("a pair of keys writes the parts they share once", () => {
  expect(keyPairLabelOf("ctrl+shift+p", "ctrl+shift+n")).toBe("ctrl-shift-p/n");
});

test("a pair of keys that share only part of a key writes both whole", () => {
  expect(keyPairLabelOf("ctrl+p", "alt+p")).toBe("ctrl-p/alt-p");
});
