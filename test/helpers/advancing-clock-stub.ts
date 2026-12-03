import type { Clock } from "../../src/clock/clock.ts";

export class AdvancingClockStub implements Clock {
  constructor(
    private time: Date,
    private readonly stepMilliseconds: number,
  ) {}

  now(): Date {
    const now = this.time;
    this.time = new Date(now.getTime() + this.stepMilliseconds);
    return now;
  }
}
