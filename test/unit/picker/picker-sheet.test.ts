import { expect, test } from "bun:test";
import { FollowingListWindow } from "../../../src/picker/following-list-window.ts";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { pickerSheetOf } from "../../../src/picker/picker-sheet.ts";
import type { PickerHint, PickerSnapshot } from "../../../src/picker/picker.ts";
import { PLUM } from "../../../src/theme/palette.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { MarkdownSpy } from "../../helpers/markdown-spy.ts";

test("the title names the stash", () => {
  const sheet = sheetOf({ scope: "project" });

  expect(sheet.title).toBe("stash");
});

test("each draft is an item named by its first line, with its age, place and branch as its detail", () => {
  const sheet = sheetOf({
    rows: [
      { text: "one\nmore", age: "1m", place: "a", selected: false, hits: [] },
      { text: "two", age: "2m", place: "b", branch: "main", selected: true, hits: [] },
    ],
  });

  expect(sheet.items).toEqual([
    { id: "0", label: "one", detail: "1m · a" },
    { id: "1", label: "two", detail: "2m · b · main" },
  ]);
});

test("the selected draft's item is the selected one", () => {
  const sheet = sheetOf({
    rows: [
      { text: "one\nmore", age: "1m", place: "a", selected: false, hits: [] },
      { text: "two", age: "2m", place: "b", selected: true, hits: [] },
    ],
  });

  expect(sheet.selected).toBe("1");
});

test("an empty picker says why it is empty", () => {
  const sheet = sheetOf({ empty: "no match" });

  expect(sheet.empty).toBe("no match");
});

test("the sheet carries the filter, its cursor and a placeholder for a host that draws its own search field", () => {
  const sheet = sheetOf({ query: "todo", cursor: 2 });

  expect(sheet).toMatchObject({ query: "todo", cursor: 2, placeholder: "type to filter" });
});

test("a terminal draws the sheet with the plugin's own look, its laid out box and its colours", () => {
  const sheet = sheetOf({}, [{ key: "enter", does: "insert", compact: true }]);

  expect(sheet.term.look).toBe("omp-stash");
  expect(sheet.term.palette).toBe(PLUM);
  expect(sheet.term.stash.rows[0][0].t).toBe("╭ ");
  expect(sheet.term.stash.width).toBe(sheet.term.stash.rows[0].reduce((sum, span) => sum + span.t.length, 0));
});

function sheetOf(snapshot: Partial<PickerSnapshot> = {}, hints: PickerHint[] = [], rows = 24) {
  return pickerSheetOf(
    { scope: "path", scopes: [], total: 0, scoped: [], help: false, query: "", cursor: 0, rows: [], ...snapshot },
    hints,
    { columns: 80, rows },
    new MeasuredTextCutter(Bun.stringWidth),
    new GlyphsStub(),
    PLUM,
    new FollowingListWindow(),
    new MarkdownSpy(),
    new FollowingTextWindow(),
  );
}
