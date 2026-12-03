import { expect, test } from "bun:test";
import { OmpPrompt } from "../../../src/restore/omp-prompt.ts";
import { OmpEditorTextSpy } from "../../helpers/omp-editor-text-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { editor } = makeSUT();

  expect(editor.messages).toEqual([]);
});

test("text reads the editor text", () => {
  const { sut, editor } = makeSUT();
  editor.editorText = "half a thought";

  expect(sut.text()).toBe("half a thought");
});

test("replace sets the editor text", () => {
  const { sut, editor } = makeSUT();

  sut.replace("new text");

  expect(editor.messages).toEqual(["setEditorText new text"]);
});

function makeSUT() {
  const editor = new OmpEditorTextSpy();
  const sut = new OmpPrompt(editor.context);
  trackForMemoryLeaks(sut, "OmpPrompt");
  trackForMemoryLeaks(editor, "OmpEditorTextSpy");
  return { sut, editor };
}
