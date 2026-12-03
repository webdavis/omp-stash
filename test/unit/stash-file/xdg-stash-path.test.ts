import { expect, test } from "bun:test";
import { XdgStashPath } from "../../../src/stash-file/xdg-stash-path.ts";
import { EnvironmentStub } from "../../helpers/environment-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the environment", () => {
  expect(() => makeSUT(undefined)).not.toThrow();
});

test("the stash sits under XDG_DATA_HOME when it is an absolute path", () => {
  const { sut } = makeSUT({ XDG_DATA_HOME: "/data", HOME: "/home/me" });

  const path = sut.get();

  expect(path).toBe("/data/omp-stash/stash.db");
});

test("the stash sits under the home folder when XDG_DATA_HOME is unset", () => {
  const { sut } = makeSUT({ HOME: "/home/me" });

  const path = sut.get();

  expect(path).toBe("/home/me/.local/share/omp-stash/stash.db");
});

test("the stash sits under the home folder when XDG_DATA_HOME is empty", () => {
  const { sut } = makeSUT({ XDG_DATA_HOME: "", HOME: "/home/me" });

  const path = sut.get();

  expect(path).toBe("/home/me/.local/share/omp-stash/stash.db");
});

test("the stash sits under the home folder when XDG_DATA_HOME is a relative path", () => {
  const { sut } = makeSUT({ XDG_DATA_HOME: "data", HOME: "/home/me" });

  const path = sut.get();

  expect(path).toBe("/home/me/.local/share/omp-stash/stash.db");
});

function makeSUT(variables: Record<string, string> | undefined) {
  const environment = new EnvironmentStub(variables);
  const sut = new XdgStashPath(environment);
  trackForMemoryLeaks(sut, "XdgStashPath");
  trackForMemoryLeaks(environment, "EnvironmentStub");
  return { sut, environment };
}
