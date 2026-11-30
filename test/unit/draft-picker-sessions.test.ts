import { expect, test } from "bun:test";
import { BufferedPendingDeletes } from "../../src/buffered-pending-deletes.ts";
import type { Draft } from "../../src/draft.ts";
import { DraftPickerSessions } from "../../src/draft-picker-sessions.ts";
import type { PendingDeletes } from "../../src/pending-deletes.ts";
import type { PickerCommand, PickerSnapshot } from "../../src/picker.ts";
import type { PickerList } from "../../src/picker-list.ts";
import type { Place, Scope } from "../../src/scope.ts";
import { DraftWriterSpy } from "../helpers/draft-writer-spy.ts";
import { PickerKeysStub } from "../helpers/picker-keys-stub.ts";
import { PickerListSpy } from "../helpers/picker-list-spy.ts";
import { RestorerSpy } from "../helpers/restorer-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };
const SELECTED: Draft = { id: 9, text: "fix the retry loop", origin: {} };
const SNAPSHOT: PickerSnapshot = { scope: "all", query: "", rows: [] };
const COMMANDS: Record<string, PickerCommand> = { "ctrl+x": { do: "delete" } };

test("constructing it does not make a list or pending deletes", () => {
  const { made } = makeSUT();

  expect(made).toEqual([]);
});

test("it opens a session on a list made for the place and scope it was given", () => {
  const { sut, made } = makeSUT();

  const session = sut.open(PLACE, "all");

  expect(made).toEqual(["deletes", "list /work/a all"]);
  expect(session.snapshot()).toEqual(SNAPSHOT);
});

test("the session and the list share one set of pending deletes", () => {
  const { sut, buffers, handed } = makeSUT();

  const session = sut.open(PLACE, "path");
  session.press({ id: "ctrl+x" });

  expect(handed).toEqual(buffers);
  expect(buffers[0].ids()).toEqual([9]);
});

function makeSUT() {
  const made: string[] = [];
  const buffers: BufferedPendingDeletes[] = [];
  const handed: PendingDeletes[] = [];
  const makeDeletes = () => {
    made.push("deletes");
    const buffer = new BufferedPendingDeletes();
    buffers.push(buffer);
    return buffer;
  };
  const makeList = (deletes: PendingDeletes, place: Place, scope: Scope): PickerList => {
    made.push(`list ${place.path} ${scope}`);
    handed.push(deletes);
    return new PickerListSpy(SELECTED, SNAPSHOT);
  };
  const keys = new PickerKeysStub(COMMANDS);
  const restorer = new RestorerSpy();
  const writer = new DraftWriterSpy({ stashed: 1 }, { removed: 1 });
  const sut = new DraftPickerSessions(makeDeletes, makeList, keys, restorer, writer);
  trackForMemoryLeaks(sut, "DraftPickerSessions");
  trackForMemoryLeaks(keys, "PickerKeysStub");
  trackForMemoryLeaks(restorer, "RestorerSpy");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  return { sut, made, buffers, handed };
}
