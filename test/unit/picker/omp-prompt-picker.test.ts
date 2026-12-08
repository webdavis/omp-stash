import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { OmpPromptPicker } from "../../../src/picker/omp-prompt-picker.ts";
import { OmpPromptSpy } from "../../helpers/omp-prompt-spy.ts";
import { PickerModelSpy } from "../../helpers/picker-model-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("show draws the model's snapshot and key hints as a picker sheet under the prompt", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { scope: "project", query: "", cursor: 0, rows: [] };
  model.shownHints = [{ key: "enter", does: "insert" }];

  void sut.show(model);

  expect(omp.messages).toContain("setWidget omp-stash-picker belowEditor");
  expect(omp.drawn()()).toMatchObject({
    title: "stash · project",
    term: {
      notes: [
        "",
        [
          { t: "enter  ", s: "warning" },
          { t: "insert", s: "muted" },
        ],
      ],
    },
  });
});

test("the drawn picker sheet follows the terminal's width", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = {
    scope: "path",
    query: "",
    cursor: 0,
    rows: [{ text: "a draft ".repeat(20), age: "2h", place: "proj", selected: false }],
  };
  void sut.show(model);
  const look = omp.drawn();
  omp.columns = 60;

  const width = look().term.rows["0"].reduce((sum, span) => sum + span.t.length, 0);

  expect(width).toBe(54);
});

test("each key read from the terminal's input reaches the model", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.input("a down");

  expect(model.messages).toEqual(["press a a", "press down undefined"]);
});

test("each key omp hands the picker reaches the model", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.press("a down");

  expect(model.messages).toEqual(["press a a", "press down undefined"]);
});

test("the input is kept from omp while the picker shows", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  const answer = omp.input("ctrl+c");

  expect(answer).toEqual({ consume: true });
});

test("the picker holds the keyboard beside the prompt while it shows", () => {
  const { sut, omp, model } = makeSUT();

  void sut.show(model);

  expect(omp.messages).toContain("custom overlay true");
});

test("a key shows the model's new state in the mounted picker", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);
  omp.mount();
  model.shown = { scope: "all", query: "", cursor: 0, rows: [] };

  omp.input("ctrl+space");

  expect(omp.painted?.title).toBe("stash · all");
});

test("the picker leaves and gives the input and the keyboard back when the model closes", () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  void sut.show(model);

  omp.input("escape");

  expect(omp.messages.slice(3)).toEqual(["input released", "keyboard released", "setWidget omp-stash-picker removed"]);
});

test("a key after the one that closes the model is not pressed", () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  void sut.show(model);

  omp.input("escape a");

  expect(model.messages).toEqual(["press escape undefined"]);
});

test("show resolves when the model closes", async () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  const shown = sut.show(model);
  const before = await Promise.race([shown.then(() => "resolved"), Promise.resolve("pending")]);

  omp.input("escape");

  expect(before).toBe("pending");
  await expect(shown).resolves.toBeUndefined();
});

test("input that holds no key leaves the picker as it is drawn", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);
  omp.mount();

  omp.input("");

  expect(omp.messages).not.toContain("redraw");
});

function makeSUT() {
  const omp = new OmpPromptSpy();
  const model = new PickerModelSpy();
  const sut = new OmpPromptPicker(
    omp.context,
    omp.keysIn,
    omp.sheet,
    omp.keyboard,
    new MeasuredTextCutter(Bun.stringWidth),
  );
  trackForMemoryLeaks(sut, "OmpPromptPicker");
  trackForMemoryLeaks(omp, "OmpPromptSpy");
  trackForMemoryLeaks(model, "PickerModelSpy");
  return { sut, omp, model };
}
