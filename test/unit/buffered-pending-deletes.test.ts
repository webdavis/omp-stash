import { expect, test } from "bun:test";
import { BufferedPendingDeletes } from "../../src/buffered-pending-deletes.ts";
import type { Draft } from "../../src/draft.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("nothing is pending at first", () => {
  const { sut } = makeSUT();

  const ids = sut.ids();

  expect(ids).toEqual([]);
});

test("a deleted draft is pending", () => {
  const { sut } = makeSUT();

  sut.delete(draft(1));

  expect(sut.has(1)).toBe(true);
});

test("undo returns the last delete", () => {
  const { sut } = makeSUT();
  sut.delete(draft(1));

  const undone = sut.undo();

  expect(undone).toEqual(draft(1));
});

test("undo returns deletes newest first", () => {
  const { sut } = makeSUT();
  sut.delete(draft(1));
  sut.delete(draft(2));

  const undone = [sut.undo(), sut.undo()];

  expect(undone).toEqual([draft(2), draft(1)]);
});

test("undo with nothing pending returns nothing", () => {
  const { sut } = makeSUT();

  const undone = sut.undo();

  expect(undone).toBeUndefined();
});

test("the pending ids leave out undone deletes", () => {
  const { sut } = makeSUT();
  sut.delete(draft(1));
  sut.delete(draft(2));
  sut.undo();

  const ids = sut.ids();

  expect(ids).toEqual([1]);
});

function draft(id: number): Draft {
  return { id, text: `draft ${id}`, origin: {} };
}

function makeSUT() {
  const sut = new BufferedPendingDeletes();
  trackForMemoryLeaks(sut, "BufferedPendingDeletes");
  return { sut };
}
