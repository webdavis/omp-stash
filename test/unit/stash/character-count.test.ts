import { expect, test } from "bun:test";
import { characterCount } from "../../../src/stash/character-count.ts";

test("counts a plain text by its characters", () => {
  expect(characterCount("short")).toBe(5);
});

test("counts an emoji outside the basic plane as one character", () => {
  expect(characterCount("😀a😀")).toBe(3);
});

test("counts an empty text as zero", () => {
  expect(characterCount("")).toBe(0);
});
