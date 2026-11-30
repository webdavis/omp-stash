import { expect, test } from "bun:test";
import { OmpPrompt } from "../../src/omp-prompt.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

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

test("insertAtCursor pastes into the editor", () => {
  const { sut, editor } = makeSUT();

  sut.insertAtCursor("pasted");

  expect(editor.messages).toEqual(["pasteToEditor pasted"]);
});

class EditorSpy {
  readonly messages: string[] = [];
  editorText = "";

  context = () => ({
    ui: {
      getEditorText: (): string => {
        this.messages.push("getEditorText");
        return this.editorText;
      },
      setEditorText: (text: string): void => {
        this.messages.push(`setEditorText ${text}`);
      },
      pasteToEditor: (text: string): void => {
        this.messages.push(`pasteToEditor ${text}`);
      },
    },
  });
}

function makeSUT() {
  const editor = new EditorSpy();
  const sut = new OmpPrompt(editor.context);
  trackForMemoryLeaks(sut, "OmpPrompt");
  trackForMemoryLeaks(editor, "EditorSpy");
  return { sut, editor };
}
