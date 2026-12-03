import { expect, test } from "bun:test";
import { CachedProjectDetector } from "../../../src/place/cached-project-detector.ts";
import type { Project } from "../../../src/draft/draft.ts";
import { ClockStub } from "../../helpers/clock-stub.ts";
import { ProjectDetectorSpy } from "../../helpers/project-detector-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const START = new Date("2026-01-10T12:00:00.000Z");
const TTL_MS = 30_000;
const PROJECT: Project = { root: "/work/omp-stash", name: "omp-stash" };
const OTHER: Project = { root: "/work/other", name: "other" };

test("constructing it does not message its collaborators", () => {
  const { detector } = makeSUT({ asked: false });

  expect(detector.messages).toEqual([]);
});

test("the first ask goes to the detector", async () => {
  const { sut, detector } = makeSUT({ answers: { "/work/omp-stash": PROJECT } });

  const project = await sut.detect("/work/omp-stash");

  expect(project).toEqual(PROJECT);
  expect(detector.messages).toEqual(["detect /work/omp-stash"]);
});

test("a second ask inside the time reuses the answer", async () => {
  const { sut, detector } = makeSUT({ answers: { "/work/omp-stash": PROJECT } });

  await sut.detect("/work/omp-stash");
  const project = await sut.detect("/work/omp-stash");

  expect(project).toEqual(PROJECT);
  expect(detector.messages).toEqual(["detect /work/omp-stash"]);
});

test("an ask after the time goes to the detector again", async () => {
  const { sut, detector, clock } = makeSUT({ answers: { "/work/omp-stash": PROJECT } });

  await sut.detect("/work/omp-stash");
  clock.time = new Date(START.getTime() + TTL_MS);
  await sut.detect("/work/omp-stash");

  expect(detector.messages).toEqual(["detect /work/omp-stash", "detect /work/omp-stash"]);
});

test("different paths are remembered apart", async () => {
  const { sut, detector } = makeSUT({ answers: { "/work/omp-stash": PROJECT, "/work/other": OTHER } });

  await sut.detect("/work/omp-stash");
  const project = await sut.detect("/work/other");

  expect(project).toEqual(OTHER);
  expect(detector.messages).toEqual(["detect /work/omp-stash", "detect /work/other"]);
});

test("a missing project is remembered too", async () => {
  const { sut, detector } = makeSUT();

  await sut.detect("/tmp/nowhere");
  const project = await sut.detect("/tmp/nowhere");

  expect(project).toBeUndefined();
  expect(detector.messages).toEqual(["detect /tmp/nowhere"]);
});

test("storing a path forgets an entry for another path that is older than the time", async () => {
  const { sut, detector, clock } = makeSUT({ answers: { "/work/omp-stash": PROJECT, "/work/other": OTHER } });

  await sut.detect("/work/omp-stash");
  clock.time = new Date(START.getTime() + TTL_MS);
  await sut.detect("/work/other");
  clock.time = START;
  const project = await sut.detect("/work/omp-stash");

  expect(project).toEqual(PROJECT);
  expect(detector.messages).toEqual(["detect /work/omp-stash", "detect /work/other", "detect /work/omp-stash"]);
});

test("storing a path keeps an entry for another path that is still inside the time", async () => {
  const { sut, detector, clock } = makeSUT({ answers: { "/work/omp-stash": PROJECT, "/work/other": OTHER } });

  await sut.detect("/work/omp-stash");
  clock.time = new Date(START.getTime() + TTL_MS - 1);
  await sut.detect("/work/other");
  const project = await sut.detect("/work/omp-stash");

  expect(project).toEqual(PROJECT);
  expect(detector.messages).toEqual(["detect /work/omp-stash", "detect /work/other"]);
});

function makeSUT({ answers = {} as Record<string, Project | undefined>, asked = true } = {}) {
  const detector = new ProjectDetectorSpy(answers);
  const clock = new ClockStub(asked ? START : undefined);
  const sut = new CachedProjectDetector(detector, clock, TTL_MS);
  trackForMemoryLeaks(sut, "CachedProjectDetector");
  trackForMemoryLeaks(detector, "ProjectDetectorSpy");
  trackForMemoryLeaks(clock, "ClockStub");
  return { sut, detector, clock };
}
