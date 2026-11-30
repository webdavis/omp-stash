import type { Age } from "./age.ts";
import type { Clock } from "./clock.ts";

export class RelativeAge implements Age {
  constructor(private readonly clock: Clock) {}

  since(time: Date | undefined): string {
    if (time === undefined) return "?";
    return "now";
  }
}
