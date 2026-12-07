import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { OmpPickerView } from "../../../src/picker/omp-picker-view.ts";
import { OmpOverlaySpy } from "../../helpers/omp-overlay-spy.ts";
import { PickerModelSpy } from "../../helpers/picker-model-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const INSERT_HINT = { key: "enter", does: "insert" };
const DELETE_HINT = { key: "ctrl+x", does: "delete" };
const CLOSE_HINT = { key: "esc", does: "close" };

test("constructing it does not message its collaborators", () => {
  const { omp, model } = makeSUT();

  expect(omp.messages).toEqual([]);
  expect(model.messages).toEqual([]);
});

test("show opens an overlay", () => {
  const { sut, omp, model } = makeSUT();

  void sut.show(model);

  expect(omp.messages).toEqual(["custom overlay true"]);
});

test("a key reaches the model as its id and printable text", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.mount().onKey({ id: "a", text: "a" });

  expect(model.messages).toEqual(["press a a"]);
});

test("a key release does not reach the model", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.mount().onKey({ id: "a", text: "a", kind: "release" });

  expect(model.messages).toEqual([]);
});

test("a line wider than the width is cut with an ellipsis", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "path", query: "abcdefghijklmnop", cursor: 0, rows: [] };
  void sut.show(model);

  expect(omp.mount().paint(20)[0]).toBe("omp-stash · path · …");
});

test("the overlay closes when the model closes", () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  void sut.show(model);

  omp.mount().onKey({ id: "escape" });

  expect(omp.messages).toContain("done");
});

test("the overlay stays open while the model is open", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.mount().onKey({ id: "down" });

  expect(omp.messages).not.toContain("done");
});

test("show resolves when the model closes", async () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  const shown = sut.show(model);
  const before = await Promise.race([shown.then(() => "resolved"), Promise.resolve("pending")]);

  omp.mount().onKey({ id: "escape" });

  expect(before).toBe("pending");
  await expect(shown).resolves.toBeUndefined();
});

test("a key repaints the overlay", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.mount().onKey({ id: "down" });

  expect(omp.messages).toEqual(["custom overlay true", "requestRender"]);
});

test("the key hints show dimmed under the rows", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = {
    scope: "path",
    query: "",
    cursor: 0,
    rows: [{ text: "a draft", age: "2h", context: "proj", selected: true }],
  };
  model.shownHints = [INSERT_HINT, CLOSE_HINT];
  void sut.show(model);

  expect(omp.mount().paint(80)).toEqual([
    "omp-stash · path · ",
    "› a draft · 2h · proj",
    "[dim]enter insert · esc close",
  ]);
});

test("key hints that do not fit on one line carry on to the next", () => {
  const { sut, omp, model } = makeSUT();
  model.shownHints = [INSERT_HINT, DELETE_HINT, CLOSE_HINT];
  void sut.show(model);

  expect(omp.mount().paint(30).slice(1)).toEqual(["[dim]enter insert · ctrl+x delete", "[dim]esc close"]);
});

test("a key hint wider than the picker is cut", () => {
  const { sut, omp, model } = makeSUT();
  model.shownHints = [DELETE_HINT];
  void sut.show(model);

  expect(omp.mount().paint(8).slice(1)).toEqual(["[dim]ctrl+x …"]);
});

function makeSUT() {
  const omp = new OmpOverlaySpy();
  const model = new PickerModelSpy();
  const sut = new OmpPickerView(omp.context, omp.canvas, new MeasuredTextCutter(Bun.stringWidth));
  trackForMemoryLeaks(sut, "OmpPickerView");
  trackForMemoryLeaks(omp, "OmpOverlaySpy");
  trackForMemoryLeaks(model, "PickerModelSpy");
  return { sut, omp, model };
}
