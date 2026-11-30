import type { Sleeper } from "../../../src/sleeper.ts";

export class RealSleeper implements Sleeper {
  sleep(milliseconds: number): void {
    Bun.sleepSync(milliseconds);
  }
}
