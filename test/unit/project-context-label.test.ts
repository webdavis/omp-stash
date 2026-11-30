import { expect, test } from "bun:test";
import { ProjectContextLabel } from "../../src/project-context-label.ts";
import type { Origin } from "../../src/draft.ts";
import type { PathLabel } from "../../src/path-label.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the path label", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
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
