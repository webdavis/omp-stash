import { expect, test } from "bun:test";
import { NodeRealPaths } from "../../../src/place/node-real-paths.ts";
import { ResolverSpy } from "../../helpers/resolver-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { resolver } = makeSUT();

  expect(resolver.messages).toEqual([]);
});

test("gives the path the function resolves", () => {
  const { sut, resolver } = makeSUT();

  const path = sut.realPath("/link/work");

  expect(path).toBe("/real/work");
  expect(resolver.messages).toEqual(["realpath /link/work"]);
});

function makeSUT() {
  const resolver = new ResolverSpy();
  const sut = new NodeRealPaths(resolver.realpath);
  trackForMemoryLeaks(sut, "NodeRealPaths");
  trackForMemoryLeaks(resolver, "ResolverSpy");
  return { sut, resolver };
}
