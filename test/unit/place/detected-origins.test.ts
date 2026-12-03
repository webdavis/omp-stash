import { expect, test } from "bun:test";
import { DetectedOrigins } from "../../../src/place/detected-origins.ts";
import type { Project } from "../../../src/draft/draft.ts";
import { WorkplaceStub, type WorkplaceFields } from "../../helpers/workplace-stub.ts";
import { ProjectDetectorSpy } from "../../helpers/project-detector-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const PATH = "/work/omp-stash/src";
const PROJECT: Project = { root: "/work/omp-stash", name: "omp-stash" };

test("constructing it does not message its collaborators", () => {
  const { detector } = makeSUT({ fields: undefined });

  expect(detector.messages).toEqual([]);
});

test("it joins the path, project, session and profile", async () => {
  const { sut } = makeSUT({ fields: { path: PATH, session: "s1", profile: "work" }, project: PROJECT });

  const origin = await sut.now();

  expect(origin).toStrictEqual({ path: PATH, project: PROJECT, session: "s1", profile: "work" });
});

test("a missing project is left out", async () => {
  const { sut } = makeSUT({ fields: { path: PATH, session: "s1", profile: "work" } });

  const origin = await sut.now();

  expect(origin).toStrictEqual({ path: PATH, session: "s1", profile: "work" });
});

test("a missing session is left out", async () => {
  const { sut } = makeSUT({ fields: { path: PATH, profile: "work" }, project: PROJECT });

  const origin = await sut.now();

  expect(origin).toStrictEqual({ path: PATH, project: PROJECT, profile: "work" });
});

test("a missing profile is left out", async () => {
  const { sut } = makeSUT({ fields: { path: PATH, session: "s1" }, project: PROJECT });

  const origin = await sut.now();

  expect(origin).toStrictEqual({ path: PATH, project: PROJECT, session: "s1" });
});

function makeSUT({
  fields = { path: PATH } as WorkplaceFields | undefined,
  project = undefined as Project | undefined,
} = {}) {
  const workplace = new WorkplaceStub(fields);
  const detector = new ProjectDetectorSpy({ [PATH]: project });
  const sut = new DetectedOrigins(workplace, detector);
  trackForMemoryLeaks(sut, "DetectedOrigins");
  trackForMemoryLeaks(workplace, "WorkplaceStub");
  trackForMemoryLeaks(detector, "ProjectDetectorSpy");
  return { sut, workplace, detector };
}
