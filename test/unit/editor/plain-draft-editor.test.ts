import { expect, test } from "bun:test";
import type { EditorKey } from "../../../src/editor/draft-editor.ts";
import { PlainDraftEditor } from "../../../src/editor/plain-draft-editor.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("typed text, a paste and enter go in at the cursor, which starts at the end", () => {
  const { sut } = makeSUT("retry");

  press(
    sut,
    { id: "space", printable: " " },
    { id: "paste", printable: "the loop", pasted: "the\nloop" },
    { id: "enter" },
  );

  expect(sut.view()).toEqual({ text: "retry the\nloop\n", cursor: 15, mode: "plain", pending: "" });
});

test("backspace removes the character before the cursor, a line break included", () => {
  const { sut } = makeSUT("one\n");

  press(sut, { id: "backspace" }, { id: "backspace" });

  expect(sut.view()).toMatchObject({ text: "on", cursor: 2 });
});

test("left and right step over a line break, and up and down keep the column where the line allows", () => {
  const { sut } = makeSUT("first\nab\nthird");
  const cursors: number[] = [];

  for (const id of ["up", "up", "right", "left", "left", "down", "down", "up", "up"]) {
    sut.press({ id });
    cursors.push(sut.view().cursor);
  }

  expect(cursors).toEqual([8, 2, 3, 2, 1, 7, 10, 7, 1]);
});

test("alt+b and alt+f move by word across lines, and ctrl+w cuts the word before the cursor", () => {
  const { sut } = makeSUT("retry the\nloop now");
  const cursors: number[] = [];

  for (const id of ["alt+b", "alt+b", "alt+left", "alt+f", "alt+right"]) {
    sut.press({ id });
    cursors.push(sut.view().cursor);
  }
  sut.press({ id: "ctrl+w" });

  expect(cursors).toEqual([15, 10, 6, 9, 14]);
  expect(sut.view()).toMatchObject({ text: "retry the\n now", cursor: 10 });
});

function press(sut: PlainDraftEditor, ...keys: EditorKey[]): void {
  for (const key of keys) sut.press(key);
}

function makeSUT(text: string) {
  const sut = new PlainDraftEditor(text);
  trackForMemoryLeaks(sut, "PlainDraftEditor");
  return { sut };
}
