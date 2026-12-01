import { expect, test } from "bun:test";
import { KeyedOnceGuard } from "../../src/keyed-once-guard.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("an action runs the first time its key comes", () => {
  const { sut, ran } = makeSUT();

  sut.once("locked", () => ran.push("locked"));

  expect(ran).toEqual(["locked"]);
});

test("an action does not run the second time its key comes", () => {
  const { sut, ran } = makeSUT();

  sut.once("locked", () => ran.push("first"));
  sut.once("locked", () => ran.push("second"));

  expect(ran).toEqual(["first"]);
});

test("an action under another key still runs", () => {
  const { sut, ran } = makeSUT();

  sut.once("locked", () => ran.push("locked"));
  sut.once("read-only", () => ran.push("read-only"));

  expect(ran).toEqual(["locked", "read-only"]);
});

function makeSUT() {
  const ran: string[] = [];
  const sut = new KeyedOnceGuard();
  trackForMemoryLeaks(sut, "KeyedOnceGuard");
  return { sut, ran };
}
