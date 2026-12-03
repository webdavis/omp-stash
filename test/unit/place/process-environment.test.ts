import { expect, test } from "bun:test";
import { ProcessEnvironment } from "../../../src/place/process-environment.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("gives the value of a variable", () => {
  const { sut } = makeSUT({ OMP_PROFILE: "work" });

  expect(sut.get("OMP_PROFILE")).toBe("work");
});

test("gives nothing for a variable that is not set", () => {
  const { sut } = makeSUT({});

  expect(sut.get("OMP_PROFILE")).toBeUndefined();
});

function makeSUT(variables: Record<string, string | undefined>) {
  const sut = new ProcessEnvironment(variables);
  trackForMemoryLeaks(sut, "ProcessEnvironment");
  return { sut };
}
