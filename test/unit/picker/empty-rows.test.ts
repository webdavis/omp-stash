import { expect, test } from "bun:test";
import { emptyRowsOf } from "../../../src/picker/empty-rows.ts";

test("a filter that matches nothing says so and teaches how to widen it", () => {
  const rows = emptyRowsOf("no match", "zzz", "path", "ctrl-space");

  expect(rows).toEqual([
    [{ t: '  No draft matches "zzz".', s: "text" }],
    [
      { t: "  " },
      { t: "backspace", s: "key" },
      { t: " widens the filter, ", s: "muted" },
      { t: "ctrl-space", s: "key" },
      { t: " looks everywhere.", s: "muted" },
    ],
  ]);
});

test("a filter that matches nothing everywhere only teaches backspace", () => {
  const rows = emptyRowsOf("no match", "zzz", "all", "ctrl-space");

  expect(rows[1]).toEqual([{ t: "  " }, { t: "backspace", s: "key" }, { t: " widens the filter.", s: "muted" }]);
});

test("a scope with no drafts says so and teaches the scope key", () => {
  const rows = emptyRowsOf("nothing stashed", "", "project", "tab");

  expect(rows).toEqual([
    [{ t: "  Nothing stashed here.", s: "text" }],
    [{ t: "  " }, { t: "tab", s: "key" }, { t: " looks everywhere.", s: "muted" }],
  ]);
});

test("a stash with no drafts at all just says so", () => {
  const rows = emptyRowsOf("nothing stashed", "", "all", "ctrl-space");

  expect(rows).toEqual([[{ t: "  Nothing stashed.", s: "text" }]]);
});
