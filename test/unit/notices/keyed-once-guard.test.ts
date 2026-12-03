import { expect, test } from "bun:test";
import { KeyedOnceGuard } from "../../../src/notices/keyed-once-guard.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("it runs the action the first time a key is seen", () => {
  const { sut } = makeSUT();
  const runs: string[] = [];

  sut.once("a", () => runs.push("a"));

  expect(runs).toEqual(["a"]);
});

test("it never runs an action again for a key it has seen", () => {
  const { sut } = makeSUT();
  const runs: string[] = [];

  sut.once("a", () => runs.push("first"));
  sut.once("a", () => runs.push("second"));
  sut.once("a", () => runs.push("third"));

  expect(runs).toEqual(["first"]);
});

test("each key is remembered on its own", () => {
  const { sut } = makeSUT();
  const runs: string[] = [];

  sut.once("a", () => runs.push("a"));
  sut.once("b", () => runs.push("b"));
  sut.once("a", () => runs.push("a again"));

  expect(runs).toEqual(["a", "b"]);
});

test("separate guards remember separately", () => {
  const { sut: first } = makeSUT();
  const { sut: second } = makeSUT();
  const runs: string[] = [];

  first.once("a", () => runs.push("first"));
  second.once("a", () => runs.push("second"));

  expect(runs).toEqual(["first", "second"]);
});

function makeSUT() {
  const sut = new KeyedOnceGuard();
  trackForMemoryLeaks(sut, "KeyedOnceGuard");
  return { sut };
}
