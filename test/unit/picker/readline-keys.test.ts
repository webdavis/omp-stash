import { expect, test } from "bun:test";
import { readlineEditFor } from "../../../src/picker/readline-keys.ts";

test("backspace cuts the character before the cursor", () => {
  const edits = ["backspace"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "left", cut: true }]);
});
