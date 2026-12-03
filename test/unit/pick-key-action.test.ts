import { expect, test } from "bun:test";
import type { PickerModel } from "../../src/picker-model.ts";
import type { PickerView } from "../../src/picker-view.ts";
import { PickKeyAction } from "../../src/pick-key-action.ts";
import type { Place } from "../../src/scope.ts";
import { CurrentPlaceStub } from "../helpers/current-place-stub.ts";
import { PickerModelSpy } from "../helpers/picker-model-spy.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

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

class PickerViewSpy implements PickerView {
  readonly shown: PickerModel[] = [];

  async show(model: PickerModel): Promise<void> {
    this.shown.push(model);
  }
}

function makeSUT({ asked = true } = {}) {
  const opened: Place[] = [];
  const places = new CurrentPlaceStub(asked ? PLACE : undefined);
  const settings = new SettingsStub(asked ? { scope: "path" } : undefined);
  const model = new PickerModelSpy();
  const view = new PickerViewSpy();
  const open = (place: Place): PickerModel => {
    opened.push(place);
    return model;
  };
  const sut = new PickKeyAction(places, settings, { open }, view);
  trackForMemoryLeaks(sut, "PickKeyAction");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(model, "PickerModelSpy");
  trackForMemoryLeaks(view, "PickerViewSpy");
  return { sut, opened, view, model };
}
