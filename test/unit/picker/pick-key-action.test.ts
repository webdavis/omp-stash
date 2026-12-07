import { expect, test } from "bun:test";
import type { PickerModel } from "../../../src/picker/picker-model.ts";
import { PickKeyAction } from "../../../src/picker/pick-key-action.ts";
import type { Place } from "../../../src/draft/scope.ts";
import { CurrentPlaceStub } from "../../helpers/current-place-stub.ts";
import { PickerModelSpy } from "../../helpers/picker-model-spy.ts";
import { PickerViewSpy } from "../../helpers/picker-view-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };

test("constructing it does not message its collaborators", () => {
  const { opened, view } = makeSUT({ asked: false });

  expect(opened).toEqual([]);
  expect(view.shown).toEqual([]);
});

test("it opens a picker at the current place", async () => {
  const { sut, opened } = makeSUT();

  await sut.run();

  expect(opened).toEqual([PLACE]);
});

test("it shows the view with the new picker", async () => {
  const { sut, view, model } = makeSUT();

  await sut.run();

  expect(view.shown).toEqual([model]);
});

test("a press while a picker opens opens no other picker", async () => {
  const { sut, view } = makeSUT();

  await Promise.all([sut.run(), sut.run()]);

  expect(view.shown).toHaveLength(1);
});

test("a press after the picker closes opens a picker again", async () => {
  const { sut, view } = makeSUT();
  await sut.run();

  await sut.run();

  expect(view.shown).toHaveLength(2);
});

function makeSUT({ asked = true } = {}) {
  const opened: Place[] = [];
  const places = new CurrentPlaceStub(asked ? PLACE : undefined);
  const model = new PickerModelSpy();
  const view = new PickerViewSpy();
  const open = (place: Place): PickerModel => {
    opened.push(place);
    return model;
  };
  const sut = new PickKeyAction(places, open, view);
  trackForMemoryLeaks(sut, "PickKeyAction");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(model, "PickerModelSpy");
  trackForMemoryLeaks(view, "PickerViewSpy");
  return { sut, opened, view, model };
}
