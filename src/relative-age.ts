import type { Age } from "./age.ts";
import type { Clock } from "./clock.ts";

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

export function relativeAgeOf(time: Date | undefined, now: Date): string {
  if (time === undefined) return "?";
  const minutes = Math.floor((now.getTime() - time.getTime()) / MILLISECONDS_PER_MINUTE);
  if (minutes < 1) return "now";
  if (minutes < MINUTES_PER_HOUR) return `${minutes}m`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) return `${hours}h`;
  return `${Math.floor(hours / HOURS_PER_DAY)}d`;
}

export class RelativeAge implements Age {
  constructor(private readonly clock: Clock) {}

  since(time: Date | undefined): string {
    if (time === undefined) return "?";
    return relativeAgeOf(time, this.clock.now());
  }
}
