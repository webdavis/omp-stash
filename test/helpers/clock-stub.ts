import type { Clock } from "../../src/clock.ts";

export class ClockStub implements Clock {
  constructor(private readonly time: Date | undefined) {}

  now(): Date {
    if (this.time === undefined) throw new Error("the clock was asked");
    return this.time;
  }
}
