import { expect, test } from "bun:test";
import type { Project } from "../../../src/draft/draft.ts";
import { ProjectCurrentPlace } from "../../../src/place/project-current-place.ts";
import { ProjectDetectorSpy } from "../../helpers/project-detector-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";
import { WorkplaceStub } from "../../helpers/workplace-stub.ts";

const PATH = "/work/omp-stash/src";
const PROJECT: Project = { root: "/work/omp-stash", name: "omp-stash" };

test("constructing it does not message its collaborators", () => {
  const { detector } = makeSUT({ asked: false });

  expect(detector.messages).toEqual([]);
});

test("the path is the workplace's path", async () => {
  const { sut } = makeSUT();

  const place = await sut.now();

  expect(place.path).toBe(PATH);
});

test("the key is the project root", async () => {
  const { sut } = makeSUT({ project: PROJECT });

  const place = await sut.now();

  expect(place.projectKey).toBe("/work/omp-stash");
});

test("without a project the key is the path", async () => {
  const { sut } = makeSUT();

  const place = await sut.now();

  expect(place.projectKey).toBe(PATH);
});

test("the repository is the one that the project's worktrees share", async () => {
  const { sut } = makeSUT({ project: { ...PROJECT, repo: "/work/omp-stash/.git" } });

  const place = await sut.now();

  expect(place.repo).toBe("/work/omp-stash/.git");
});

function makeSUT({ asked = true, project = undefined as Project | undefined } = {}) {
  const workplace = new WorkplaceStub(asked ? { path: PATH } : undefined);
  const detector = new ProjectDetectorSpy({ [PATH]: project });
  const sut = new ProjectCurrentPlace(workplace, detector);
  trackForMemoryLeaks(sut, "ProjectCurrentPlace");
  trackForMemoryLeaks(workplace, "WorkplaceStub");
  trackForMemoryLeaks(detector, "ProjectDetectorSpy");
  return { sut, workplace, detector };
}
