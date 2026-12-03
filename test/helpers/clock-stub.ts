import type { Clock } from "../../src/stash/clock.ts";

export class ClockStub implements Clock {
  constructor(public time: Date | undefined) {}

  now(): Date {
    if (this.time === undefined) throw new Error("the clock was asked");
    return this.time;
  }
}
