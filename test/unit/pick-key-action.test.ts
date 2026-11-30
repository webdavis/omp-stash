import { expect, test } from "bun:test";
import type { PickerModel } from "../../src/picker-model.ts";
import type { PickerSessions } from "../../src/picker-sessions.ts";
import type { PickerSnapshot } from "../../src/picker.ts";
import type { PickerView } from "../../src/picker-view.ts";
import { PickKeyAction } from "../../src/pick-key-action.ts";
import type { Place, Scope } from "../../src/scope.ts";
import { CurrentPlaceStub } from "../helpers/current-place-stub.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };
const EMPTY: PickerSnapshot = { scope: "path", query: "", rows: [], empty: "nothing stashed" };

test("constructing it does not message its collaborators", () => {
  const { sessions, view } = makeSUT({ asked: false });

  expect(sessions.messages).toEqual([]);
  expect(view.shown).toEqual([]);
});

test("it opens the picker at the scope setting", async () => {
  const { sut, sessions } = makeSUT({ scope: "project" });

  await sut.run();

  expect(sessions.messages).toEqual(["open /work/a project"]);
});

test("it shows the view with the new session", async () => {
  const { sut, view, model } = makeSUT();

  await sut.run();

  expect(view.shown).toEqual([model]);
});

test("an empty stash still opens the picker", async () => {
  const { sut, view } = makeSUT();

  await sut.run();

  expect(view.shown).toHaveLength(1);
});

class PickerModelStub implements PickerModel {
  snapshot(): PickerSnapshot {
    return EMPTY;
  }

  press(): "open" | "closed" {
    throw new Error("a key was pressed");
  }
}

class PickerSessionsSpy implements PickerSessions {
  readonly messages: string[] = [];

  constructor(readonly model: PickerModel) {}

  open(place: Place, scope: Scope): PickerModel {
    this.messages.push(`open ${place.path} ${scope}`);
    return this.model;
  }
}

class PickerViewSpy implements PickerView {
  readonly shown: PickerModel[] = [];

  async show(model: PickerModel): Promise<void> {
    this.shown.push(model);
  }
}

function makeSUT({ asked = true, scope = "path" as Scope } = {}) {
  const places = new CurrentPlaceStub(asked ? PLACE : undefined);
  const settings = new SettingsStub(asked ? { scope } : undefined);
  const model = new PickerModelStub();
  const sessions = new PickerSessionsSpy(model);
  const view = new PickerViewSpy();
  const sut = new PickKeyAction(places, settings, sessions, view);
  trackForMemoryLeaks(sut, "PickKeyAction");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(model, "PickerModelStub");
  trackForMemoryLeaks(sessions, "PickerSessionsSpy");
  trackForMemoryLeaks(view, "PickerViewSpy");
  return { sut, sessions, view, model };
}
