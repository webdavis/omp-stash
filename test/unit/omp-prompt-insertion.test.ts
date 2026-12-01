import { expect, test } from "bun:test";
import { OmpPromptInsertion } from "../../src/omp-prompt-insertion.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { editor } = makeSUT();

  expect(editor.messages).toEqual([]);
});

test("insertAtCursor pastes into the editor", () => {
  const { sut, editor } = makeSUT();

  sut.insertAtCursor("pasted");

  expect(editor.messages).toEqual(["pasteToEditor pasted"]);
});

class OmpPasteSpy {
  readonly messages: string[] = [];

  context = () => ({
    ui: {
      pasteToEditor: (text: string): void => {
        this.messages.push(`pasteToEditor ${text}`);
      },
    },
  });
}

function makeSUT() {
  const editor = new OmpPasteSpy();
  const sut = new OmpPromptInsertion(editor.context);
  trackForMemoryLeaks(sut, "OmpPromptInsertion");
  trackForMemoryLeaks(editor, "OmpPasteSpy");
  return { sut, editor };
}
