import { expect, test } from "bun:test";
import type { Draft } from "../../../src/draft/draft.ts";
import { mentionApplied, mentionAt, mentionRowsOf } from "../../../src/mention/draft-mention.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";

const NOW = new Date(2026, 0, 10, 12, 0);
const HOME = "/work";

test("an @st: token at the start of the line or after a space, right before the cursor, gives its query", () => {
  expect(mentionAt("@st:fix", 7)).toEqual({ prefix: "@st:fix", query: "fix" });
  expect(mentionAt("say @st:", 8)).toEqual({ prefix: "@st:", query: "" });
  expect(mentionAt("say @st:fix later", 11)).toEqual({ prefix: "@st:fix", query: "fix" });
  expect(mentionAt("say@st:fix", 10)).toBeUndefined();
  expect(mentionAt("say @st:fix ", 12)).toBeUndefined();
});

test("each draft becomes a popup row of its id, its first line cut to 70 cells, and its age and place", () => {
  const inProject: Draft = {
    id: 7,
    text: "fix the loop\nand the test",
    stashedAt: new Date(NOW.getTime() - 5 * 60_000),
    origin: { path: "/work/app", project: { root: "/work/app", name: "app", branch: "main" } },
  };
  const long: Draft = { id: 8, text: "a".repeat(80), origin: { path: "/work/b" } };

  const rows = mentionRowsOf(
    [
      { draft: inProject, hits: [] },
      { draft: long, hits: [] },
    ],
    NOW,
    HOME,
    new MeasuredTextCutter(Bun.stringWidth),
  );

  expect(rows).toEqual([
    { value: "7", label: "fix the loop", description: "5m  app" },
    { value: "8", label: `${"a".repeat(69)}…`, description: "?  ~/b" },
  ]);
});

test("a draft's text takes the place of its token, and the cursor ends after the text", () => {
  const lines = ["first", "say @st:fix now", "last"];

  const applied = mentionApplied(lines, 1, 11, "fix the loop\nand the test", "@st:fix");

  expect(applied).toEqual({
    lines: ["first", "say fix the loop", "and the test now", "last"],
    cursorLine: 2,
    cursorCol: 12,
  });
});
