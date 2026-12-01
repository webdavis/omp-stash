import { expect, test } from "bun:test";
import { OmpTicker } from "../../src/omp-ticker.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type Timer = ReturnType<typeof setInterval>;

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

class OmpTimerSpy {
  readonly messages: string[] = [];
  readonly timer = {} as Timer;
  callbacks: (() => void)[] = [];

  context = () => ({
    setInterval: (callback: () => void, milliseconds?: number): Timer => {
      this.messages.push(`setInterval ${milliseconds}`);
      this.callbacks.push(callback);
      return this.timer;
    },
    clearTimer: (timer: Timer): void => {
      this.messages.push(timer === this.timer ? "clearTimer the timer" : "clearTimer another timer");
    },
  });
}

function makeSUT() {
  const omp = new OmpTimerSpy();
  const sut = new OmpTicker(omp.context);
  trackForMemoryLeaks(sut, "OmpTicker");
  trackForMemoryLeaks(omp, "OmpTimerSpy");
  return { sut, omp };
}
