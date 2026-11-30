import { expect, test } from "bun:test";
import { NodeRealPaths } from "../../src/node-real-paths.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { resolver } = makeSUT();

  expect(resolver.messages).toEqual([]);
});

class ResolverSpy {
  readonly messages: string[] = [];

  realpath = (path: string): string => {
    this.messages.push(`realpath ${path}`);
    return "/real/work";
  };
}

function makeSUT() {
  const resolver = new ResolverSpy();
  const sut = new NodeRealPaths(resolver.realpath);
  trackForMemoryLeaks(sut, "NodeRealPaths");
  trackForMemoryLeaks(resolver, "ResolverSpy");
  return { sut, resolver };
}
