import { expect, test } from "bun:test";
import { ExtensionRunner } from "@oh-my-pi/pi-coding-agent/extensibility/extensions/runner";
import { OmpKeyConflicts } from "../../../src/keys/omp-key-conflicts.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("alt+return is held by omp, which reserves alt+enter", () => {
  const { sut } = makeSUT();

  const holder = sut.holderOf("alt+return");

  expect(holder).toBe("omp");
});

type RunnerArguments = ConstructorParameters<typeof ExtensionRunner>;

function makeSUT() {
  const omp = new ExtensionRunner([], {} as RunnerArguments[1], "", {} as RunnerArguments[3], {} as RunnerArguments[4]);
  const sut = new OmpKeyConflicts(omp);
  trackForMemoryLeaks(sut, "OmpKeyConflicts");
  trackForMemoryLeaks(omp, "ExtensionRunner");
  return { sut };
}
