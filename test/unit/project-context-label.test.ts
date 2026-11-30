import { expect, test } from "bun:test";
import { ProjectContextLabel } from "../../src/project-context-label.ts";
import type { Origin } from "../../src/draft.ts";
import type { PathLabel } from "../../src/path-label.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the path label", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("a project with a branch reads its name and branch", () => {
  const { sut } = makeSUT();
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash", branch: "feat/picker" } };

  const label = sut.of(origin);

  expect(label).toBe("omp-stash · feat/picker");
});

test("a project without a branch reads its name", () => {
  const { sut } = makeSUT();
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash" } };

  const label = sut.of(origin);

  expect(label).toBe("omp-stash");
});

test("no project reads the shortened path", () => {
  const { sut } = makeSUT();
  const origin: Origin = { path: "/w/scratch" };

  const label = sut.of(origin);

  expect(label).toBe("short:/w/scratch");
});

test("no project and no path reads nothing", () => {
  const { sut } = makeSUT();
  const origin: Origin = {};

  const label = sut.of(origin);

  expect(label).toBe("");
});

class PathLabelStub implements PathLabel {
  constructor(private readonly allowed: boolean) {}

  of(path: string): string {
    if (!this.allowed) throw new Error("the path label was asked");
    return `short:${path}`;
  }
}

function makeSUT({ asked = true }: { asked?: boolean } = {}) {
  const paths = new PathLabelStub(asked);
  const sut = new ProjectContextLabel(paths);
  trackForMemoryLeaks(sut, "ProjectContextLabel");
  trackForMemoryLeaks(paths, "PathLabelStub");
  return { sut, paths };
}
