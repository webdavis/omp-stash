import { expect, test } from "bun:test";
import { OmpPromptInsertion } from "../../../src/restore/omp-prompt-insertion.ts";
import { OmpPasteSpy } from "../../helpers/omp-paste-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { editor } = makeSUT();

  expect(editor.messages).toEqual([]);
});

test("insertAtCursor puts the text in at the cursor", () => {
  const { sut, editor } = makeSUT();
  editor.text = "ab";
  editor.cursor = 1;

  sut.insertAtCursor("a draft");

  expect(editor.text).toBe("aa draftb");
});

test("insertAtCursor leaves the cursor after the text", () => {
  const { sut, editor } = makeSUT();
  editor.text = "ab";
  editor.cursor = 1;

  sut.insertAtCursor("a draft");

  expect(editor.cursor).toBe(8);
});

test("insertAtCursor puts the text at the end when omp drops the paste", () => {
  const { sut, editor } = makeSUT();
  editor.text = "ab";
  editor.dropsPastes = true;

  sut.insertAtCursor("a draft");

  expect(editor.text).toBe("aba draft");
});

function makeSUT() {
  const editor = new OmpPasteSpy();
  const sut = new OmpPromptInsertion(editor.context);
  trackForMemoryLeaks(sut, "OmpPromptInsertion");
  trackForMemoryLeaks(editor, "OmpPasteSpy");
  return { sut, editor };
}
