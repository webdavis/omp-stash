import { expect, test } from "bun:test";
import { OmpTicker } from "../../../src/indicator/omp-ticker.ts";
import { OmpTimerSpy } from "../../helpers/omp-timer-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("every starts an interval of that length that runs the work", () => {
  const { sut, omp } = makeSUT();
  const runs: string[] = [];

  sut.every(1000, () => runs.push("run"));
  omp.callbacks[0]!();

  expect(omp.messages).toEqual(["setInterval 1000"]);
  expect(runs).toEqual(["run"]);
});

test("the stop clears the interval", () => {
  const { sut, omp } = makeSUT();
  const stop = sut.every(1000, () => {});

  stop();

  expect(omp.messages).toEqual(["setInterval 1000", "clearTimer the timer"]);
});

function makeSUT() {
  const omp = new OmpTimerSpy();
  const sut = new OmpTicker(omp.context);
  trackForMemoryLeaks(sut, "OmpTicker");
  trackForMemoryLeaks(omp, "OmpTimerSpy");
  return { sut, omp };
}
