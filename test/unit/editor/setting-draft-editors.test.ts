import { expect, test } from "bun:test";
import { SettingDraftEditors } from "../../../src/editor/setting-draft-editors.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";
import { VimEngineSpy } from "../../helpers/vim-engine-spy.ts";
import { VimSettingStub } from "../../helpers/vim-setting-stub.ts";

test("with omp's vim mode on, a draft opens in the vim editor", () => {
  const { sut } = makeSUT(true);

  const editor = sut.open("retry");

  expect(editor.view()).toEqual({ text: "retry", cursor: 5, mode: "normal", pending: "" });
});

test("with omp's vim mode off, a draft opens in the plain editor", () => {
  const { sut } = makeSUT(false);

  const editor = sut.open("retry");

  expect(editor.view()).toEqual({ text: "retry", cursor: 5, mode: "plain", pending: "" });
});

function makeSUT(vim: boolean) {
  const engine = new VimEngineSpy("normal");
  const sut = new SettingDraftEditors(new VimSettingStub(vim), engine.engines);
  trackForMemoryLeaks(sut, "SettingDraftEditors");
  trackForMemoryLeaks(engine, "VimEngineSpy");
  return { sut };
}
