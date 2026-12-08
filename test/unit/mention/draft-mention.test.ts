import { expect, test } from "bun:test";
import { mentionAt } from "../../../src/mention/draft-mention.ts";

test("an @st: token at the start of the line or after a space, right before the cursor, gives its query", () => {
  expect(mentionAt("@st:fix", 7)).toEqual({ prefix: "@st:fix", query: "fix" });
  expect(mentionAt("say @st:", 8)).toEqual({ prefix: "@st:", query: "" });
  expect(mentionAt("say @st:fix later", 11)).toEqual({ prefix: "@st:fix", query: "fix" });
  expect(mentionAt("say@st:fix", 10)).toBeUndefined();
  expect(mentionAt("say @st:fix ", 12)).toBeUndefined();
});
