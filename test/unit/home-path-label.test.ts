import { expect, test } from "bun:test";
import { HomePathLabel } from "../../src/home-path-label.ts";
import type { Environment } from "../../src/environment.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the environment", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("a path under home starts with a tilde", () => {
  const { sut } = makeSUT();

  const label = sut.of("/home/me/scratch");

  expect(label).toBe("~/scratch");
});

test("a path elsewhere stays whole", () => {
  const { sut } = makeSUT();

  const label = sut.of("/tmp/scratch");

  expect(label).toBe("/tmp/scratch");
});

test("home itself reads a tilde", () => {
  const { sut } = makeSUT();

  const label = sut.of("/home/me");

  expect(label).toBe("~");
});

test("a path that only begins with home's name is not shortened", () => {
  const { sut } = makeSUT();

  const label = sut.of("/home/me2/scratch");

  expect(label).toBe("/home/me2/scratch");
});

test("with no home every path stays whole", () => {
  const { sut } = makeSUT({ home: "" });

  const label = sut.of("/home/me/scratch");

  expect(label).toBe("/home/me/scratch");
});

class EnvironmentStub implements Environment {
  constructor(private readonly variables: Record<string, string> | undefined) {}

  get(name: string): string | undefined {
    if (this.variables === undefined) throw new Error("the environment was asked");
    return this.variables[name];
  }
}

function makeSUT({ home = "/home/me", asked = true }: { home?: string; asked?: boolean } = {}) {
  const environment = new EnvironmentStub(asked ? (home === "" ? {} : { HOME: home }) : undefined);
  const sut = new HomePathLabel(environment);
  trackForMemoryLeaks(sut, "HomePathLabel");
  trackForMemoryLeaks(environment, "EnvironmentStub");
  return { sut, environment };
}
