import { expect, test } from "bun:test";
import { RelativeAge } from "../../src/relative-age.ts";
import type { Clock } from "../../src/clock.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the clock", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("under a minute reads now", () => {
  const { sut } = makeSUT();

  const age = sut.since(ago(30_000));

  expect(age).toBe("now");
});

test("an unknown time reads ?", () => {
  const { sut } = makeSUT();

  const age = sut.since(undefined);

  expect(age).toBe("?");
});

test("minutes read as minutes", () => {
  const { sut } = makeSUT();

  const age = sut.since(ago(5 * MINUTE));

  expect(age).toBe("5m");
});

test("hours read as hours", () => {
  const { sut } = makeSUT();

  const age = sut.since(ago(3 * HOUR + 20 * MINUTE));

  expect(age).toBe("3h");
});

test("days read as days", () => {
  const { sut } = makeSUT();

  const age = sut.since(ago(2 * DAY + 5 * HOUR));

  expect(age).toBe("2d");
});

test("a time in the future reads now", () => {
  const { sut } = makeSUT();

  const age = sut.since(ago(-5 * MINUTE));

  expect(age).toBe("now");
});

const NOW = new Date("2026-01-10T12:00:00.000Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

class ClockStub implements Clock {
  constructor(private readonly time: Date | undefined) {}

  now(): Date {
    if (this.time === undefined) throw new Error("the clock was asked");
    return this.time;
  }
}

function makeSUT({ asked = true }: { asked?: boolean } = {}) {
  const clock = new ClockStub(asked ? NOW : undefined);
  const sut = new RelativeAge(clock);
  trackForMemoryLeaks(sut, "RelativeAge");
  trackForMemoryLeaks(clock, "ClockStub");
  return { sut, clock };
}

function ago(milliseconds: number): Date {
  return new Date(NOW.getTime() - milliseconds);
}
