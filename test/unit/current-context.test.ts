import { expect, test } from "bun:test";
import { CurrentContext } from "../../src/current-context.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type FakeContext = { name: string };

test("get returns the latest context remembered", () => {
  const { sut } = makeSUT();
  sut.remember({ name: "first" });

  expect(sut.get()).toEqual({ name: "first" });
});

function makeSUT() {
  const sut = new CurrentContext<FakeContext>();
  trackForMemoryLeaks(sut, "CurrentContext");
  return { sut };
}
