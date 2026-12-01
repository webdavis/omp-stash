import { expect, test } from "bun:test";
import { KeyedOnceGuard } from "../../src/keyed-once-guard.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("a key is new the first time", () => {
  const { sut } = makeSUT();

  expect(sut.firstTime("locked")).toBe(true);
});

test("a key is not new the second time", () => {
  const { sut } = makeSUT();
  sut.firstTime("locked");

  expect(sut.firstTime("locked")).toBe(false);
});

test("another key is still new", () => {
  const { sut } = makeSUT();
  sut.firstTime("locked");

  expect(sut.firstTime("read-only")).toBe(true);
});

function makeSUT() {
  const sut = new KeyedOnceGuard();
  trackForMemoryLeaks(sut, "KeyedOnceGuard");
  return { sut };
}
