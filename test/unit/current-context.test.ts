import { expect, test } from "bun:test";
import { CurrentContext } from "../../src/current-context.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type FakeContext = { name: string };

test("get returns the latest context remembered", () => {
  const { sut } = makeSUT();
  sut.remember({ name: "first" });

  expect(sut.get()).toEqual({ name: "first" });
});

test("remember replaces the context", () => {
  const { sut } = makeSUT();
  sut.remember({ name: "first" });

  sut.remember({ name: "second" });

  expect(sut.get()).toEqual({ name: "second" });
});

test("tracking remembers the context before the handler runs", () => {
  const { sut } = makeSUT();
  const handler = sut.tracking((_event: string, _context: FakeContext) => sut.get());

  const seen = handler("event", { name: "current" });

  expect(seen).toEqual({ name: "current" });
});

test("tracking returns the result of the handler", async () => {
  const { sut } = makeSUT();
  const handler = sut.tracking(async (_event: string, _context: FakeContext) => "done");

  const result = handler("event", { name: "current" });

  await expect(result).resolves.toBe("done");
});

function makeSUT() {
  const sut = new CurrentContext<FakeContext>();
  trackForMemoryLeaks(sut, "CurrentContext");
  return { sut };
}
