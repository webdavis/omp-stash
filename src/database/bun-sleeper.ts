import type { Sleeper } from "./sleeper.ts";

export class BunSleeper implements Sleeper {
  constructor(private readonly sleepSync: (milliseconds: number) => void) {}

  sleep(milliseconds: number): void {
    this.sleepSync(milliseconds);
  }
}
