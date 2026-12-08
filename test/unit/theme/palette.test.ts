import { expect, test } from "bun:test";
import { PLUM } from "../../../src/theme/palette.ts";

test("every plum colour is written as #rrggbb", () => {
  const notHex = Object.entries(PLUM).filter(([, colour]) => !/^#[0-9a-f]{6}$/.test(colour));

  expect(notHex).toEqual([]);
});

test("plum fills the box in its dark grey and marks the chosen row with its purple bar", () => {
  expect([PLUM.fill, PLUM.bar]).toEqual(["#161a21", "#c792ea"]);
});
