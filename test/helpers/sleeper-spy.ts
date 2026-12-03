import type { Sleeper } from "../../src/sleeper.ts";

export class SleeperSpy implements Sleeper {
  readonly messages: number[] = [];

  sleep(milliseconds: number): void {
    this.messages.push(milliseconds);
  }
}
