import type { Clock } from "./clock.ts";

export class SystemClock implements Clock {
  constructor(private readonly time: () => Date) {}

  now(): Date {
    return this.time();
  }
}
