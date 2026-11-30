import { expect, test } from "bun:test";
import { SystemClock } from "../../src/system-clock.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { time } = makeSUT();

  expect(time.messages).toEqual([]);
});

test("gives the time the function reports", () => {
  const { sut } = makeSUT();

  expect(sut.now()).toEqual(new Date("2026-01-02T03:04:05Z"));
});

class TimeSpy {
  readonly messages: string[] = [];

  constructor(private readonly answer: Date) {}

  now = (): Date => {
    this.messages.push("now");
    return this.answer;
  };
}

function makeSUT() {
  const time = new TimeSpy(new Date("2026-01-02T03:04:05Z"));
  const sut = new SystemClock(time.now);
  trackForMemoryLeaks(sut, "SystemClock");
  trackForMemoryLeaks(time, "TimeSpy");
  return { sut, time };
}
