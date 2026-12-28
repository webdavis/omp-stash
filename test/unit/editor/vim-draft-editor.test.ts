import { expect, test } from "bun:test";
import type { EditorKey } from "../../../src/editor/draft-editor.ts";
import type { VimMode } from "../../../src/editor/vim-engine.ts";
import { VimDraftEditor } from "../../../src/editor/vim-draft-editor.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";
import { VimEngineSpy } from "../../helpers/vim-engine-spy.ts";

test("in insert mode vim gets each key first, and a key it leaves is typed and reported to it", () => {
  const { sut, engine } = makeSUT("retry", { mode: "insert", taken: ["escape"] });

  press(sut, { id: "escape" }, { id: "s", printable: "s" });

  expect(engine.messages).toEqual(["handle escape at 5", "handle s at 5", 'typed after "retry" at 5']);
  expect(sut.view()).toEqual({ text: "retrys", cursor: 6, mode: "insert", pending: "" });
});

test("in normal mode a key vim leaves is not typed", () => {
  const { sut } = makeSUT("retry");

  press(sut, { id: "ctrl+o" }, { id: "s", printable: "s" });

  expect(sut.view()).toMatchObject({ text: "retry", cursor: 5, mode: "normal" });
});

test("in replace mode a line break that vim leaves is typed and reported to it", () => {
  const { sut, engine } = makeSUT("retry", { mode: "replace" });

  press(sut, { id: "enter" });

  expect(engine.messages).toEqual(["handle enter at 5", 'typed after "retry" at 5']);
  expect(sut.view()).toMatchObject({ text: "retry\n", cursor: 6 });
});

test("a paste is typed in any mode without going through vim", () => {
  const { sut, engine } = makeSUT("retry");

  press(sut, { id: "paste", printable: "dw", pasted: "dw" });

  expect(engine.messages).toEqual(['typed after "retry" at 5']);
  expect(sut.view()).toMatchObject({ text: "retrydw", cursor: 7 });
});

test("the view holds vim's visual selection", () => {
  const { sut, engine } = makeSUT("retry", { mode: "visual" });
  engine.selected = { from: 1, to: 3 };

  expect(sut.view()).toMatchObject({ mode: "visual", selection: { from: 1, to: 3 } });
});

test("replace puts a text in place of the buffer at the cursor's offset and reports the change to vim", () => {
  const { sut, engine } = makeSUT("retry the loop");
  engine.buffer.cursor = 6;

  sut.replace("retry");

  expect(sut.view()).toMatchObject({ text: "retry", cursor: 5 });
  expect(engine.messages).toEqual(['typed after "retry the loop" at 6']);
});

function press(sut: VimDraftEditor, ...keys: EditorKey[]): void {
  for (const key of keys) sut.press(key);
}

function makeSUT(text: string, { mode = "normal", taken = [] }: { mode?: VimMode; taken?: string[] } = {}) {
  const engine = new VimEngineSpy(mode, taken);
  const sut = new VimDraftEditor(text, engine.engines);
  trackForMemoryLeaks(sut, "VimDraftEditor");
  trackForMemoryLeaks(engine, "VimEngineSpy");
  return { sut, engine };
}
