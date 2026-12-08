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

function press(sut: PlainDraftEditor, ...keys: EditorKey[]): void {
  for (const key of keys) sut.press(key);
}

function makeSUT(text: string) {
  const sut = new PlainDraftEditor(text);
  trackForMemoryLeaks(sut, "PlainDraftEditor");
  return { sut };
}
