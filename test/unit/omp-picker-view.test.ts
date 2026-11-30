import { expect, test } from "bun:test";
import type { PickerModel } from "../../src/picker-model.ts";
import type { PickerKey, PickerSnapshot } from "../../src/picker.ts";
import { OmpPickerView } from "../../src/omp-picker-view.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type Canvas = {
  paint(width: number): readonly string[];
  onKey(key: { id: string; text?: string; kind?: "press" | "repeat" | "release" }): boolean;
};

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

test("the filter line shows the scope and the query", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "project", query: "todo", rows: [] };
  void sut.show(model);

  expect(omp.mount().paint(80)[0]).toBe("omp-stash · project · todo");
});

test("a selected row is marked and shows its text, age and context", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = {
    scope: "path",
    query: "",
    rows: [{ text: "first line", age: "2h", context: "proj", selected: true }],
  };
  void sut.show(model);

  expect(omp.mount().paint(80)[1]).toBe("› first line · 2h · proj");
});

test("a row that is not selected has a blank marker", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "path", query: "", rows: [{ text: "other", age: "1d", context: "x", selected: false }] };
  void sut.show(model);

  expect(omp.mount().paint(80)[1]).toBe("  other · 1d · x");
});

test("a row shows only the first line of its text", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = {
    scope: "path",
    query: "",
    rows: [{ text: "first\nsecond", age: "1d", context: "x", selected: false }],
  };
  void sut.show(model);

  expect(omp.mount().paint(80)[1]).toBe("  first · 1d · x");
});

test("an empty picker shows why it is empty", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "path", query: "", rows: [], empty: "nothing stashed" };
  void sut.show(model);

  expect(omp.mount().paint(80)).toEqual(["omp-stash · path · ", "nothing stashed"]);
});

test("a line wider than the width is cut with an ellipsis", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "path", query: "abcdefghijklmnop", rows: [] };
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

class OmpSpy {
  readonly messages: string[] = [];
  private factory:
    | ((host: { requestRender(): void }, theme: unknown, keybindings: unknown, done: (result: void) => void) => Canvas)
    | undefined;

  context = () => ({
    ui: {
      custom: (factory: NonNullable<OmpSpy["factory"]>, options?: { overlay?: boolean }): Promise<void> => {
        this.messages.push(`custom overlay ${options?.overlay}`);
        this.factory = factory;
        return new Promise((resolve) => (this.closeOverlay = resolve));
      },
    },
  });

  private closeOverlay: () => void = () => {};

  canvas = (props: Canvas): Canvas => props;

  mount(): Canvas {
    const host = { requestRender: () => this.messages.push("requestRender") };
    return this.factory!(host, undefined, undefined, () => {
      this.messages.push("done");
      this.closeOverlay();
    });
  }
}

class PickerModelStub implements PickerModel {
  readonly messages: string[] = [];
  answer: "open" | "closed" = "open";
  shown: PickerSnapshot = { scope: "path", query: "", rows: [] };

  snapshot(): PickerSnapshot {
    return this.shown;
  }

  press(key: PickerKey): "open" | "closed" {
    this.messages.push(`press ${key.id} ${key.printable}`);
    return this.answer;
  }
}

function makeSUT() {
  const omp = new OmpSpy();
  const model = new PickerModelStub();
  const sut = new OmpPickerView(omp.context, omp.canvas);
  trackForMemoryLeaks(sut, "OmpPickerView");
  trackForMemoryLeaks(omp, "OmpSpy");
  trackForMemoryLeaks(model, "PickerModelStub");
  return { sut, omp, model };
}
