import { expect, test } from "bun:test";
import { isBlank } from "../../src/blank-text.ts";

test("the empty text is blank", () => {
  expect(isBlank("")).toBe(true);
});
