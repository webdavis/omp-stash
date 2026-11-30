import { expect, test } from "bun:test";
import { OmpTicker } from "../../src/omp-ticker.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

type Timer = ReturnType<typeof setInterval>;

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

class OmpSpy {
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
  const omp = new OmpSpy();
  const sut = new OmpTicker(omp.context);
  trackForMemoryLeaks(sut, "OmpTicker");
  trackForMemoryLeaks(omp, "OmpSpy");
  return { sut, omp };
}
