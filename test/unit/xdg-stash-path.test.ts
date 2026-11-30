import { expect, test } from "bun:test";
import { XdgStashPath } from "../../src/xdg-stash-path.ts";
import { EnvironmentStub } from "../helpers/environment-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the environment", () => {
  expect(() => makeSUT(undefined)).not.toThrow();
});

test("uses XDG_DATA_HOME", () => {
  const { sut } = makeSUT({ XDG_DATA_HOME: "/data", HOME: "/home/me" });

  const path = sut.get();

  expect(path).toBe("/data/omp-stash/stash.db");
});

function makeSUT(variables: Record<string, string> | undefined) {
  const environment = new EnvironmentStub(variables);
  const sut = new XdgStashPath(environment);
  trackForMemoryLeaks(sut, "XdgStashPath");
  trackForMemoryLeaks(environment, "EnvironmentStub");
  return { sut, environment };
}
