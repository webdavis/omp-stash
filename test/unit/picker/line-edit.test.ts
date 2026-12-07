import { expect, test } from "bun:test";
import { lineTyped } from "../../../src/picker/line-edit.ts";

test("typed text goes in at the cursor, and the cursor moves past it", () => {
  const line = { text: "grep", cursor: 2 };

  const typed = lineTyped(line, "ab");

  expect(typed).toEqual({ text: "grabep", cursor: 4 });
});
