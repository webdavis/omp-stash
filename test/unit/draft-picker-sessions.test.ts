import { expect, test } from "bun:test";
import { BufferedPendingDeletes } from "../../src/buffered-pending-deletes.ts";
import { DraftPickerSessions } from "../../src/draft-picker-sessions.ts";
import type { PendingDeletes } from "../../src/pending-deletes.ts";
import type { PickerList } from "../../src/picker-list.ts";
import type { Place, Scope } from "../../src/scope.ts";
import { PickerListSpy } from "../helpers/picker-list-spy.ts";
import { PickerModelStub } from "../helpers/picker-model-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };

test("constructing it makes nothing", () => {
  const { made } = makeSUT();

  expect(made).toEqual([]);
});

test("it opens the model made for a list of the place and scope it was given", () => {
  const { sut, made, model } = makeSUT();

  const opened = sut.open(PLACE, "all");

  expect(made).toEqual(["deletes", "list /work/a all", "model"]);
  expect(opened).toBe(model);
});

test("the model and the list share one set of pending deletes", () => {
  const { sut, handed, deletes } = makeSUT();

  sut.open(PLACE, "path");

  expect(handed.list).toBe(deletes);
  expect(handed.model).toBe(deletes);
});

test("the model gets the list that was made", () => {
  const { sut, handed, list } = makeSUT();

  sut.open(PLACE, "path");

  expect(handed.modelList).toBe(list);
});

function makeSUT() {
  const made: string[] = [];
  const handed: { list?: PendingDeletes; model?: PendingDeletes; modelList?: PickerList } = {};
  const deletes = new BufferedPendingDeletes();
  const list = new PickerListSpy(undefined, { scope: "all", query: "", rows: [] });
  const model = new PickerModelStub();
  const sut = new DraftPickerSessions(
    () => {
      made.push("deletes");
      return deletes;
    },
    (listDeletes: PendingDeletes, place: Place, scope: Scope) => {
      made.push(`list ${place.path} ${scope}`);
      handed.list = listDeletes;
      return list;
    },
    (modelList: PickerList, modelDeletes: PendingDeletes) => {
      made.push("model");
      handed.model = modelDeletes;
      handed.modelList = modelList;
      return model;
    },
  );
  trackForMemoryLeaks(sut, "DraftPickerSessions");
  trackForMemoryLeaks(deletes, "BufferedPendingDeletes");
  trackForMemoryLeaks(list, "PickerListSpy");
  trackForMemoryLeaks(model, "PickerModelStub");
  return { sut, made, handed, deletes, list, model };
}
