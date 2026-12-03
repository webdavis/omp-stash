import type { Ticker } from "../../src/indicator/ticker.ts";

export class TickerSpy implements Ticker {
  readonly messages: string[] = [];
  private run: (() => unknown) | undefined;

  every(milliseconds: number, run: () => unknown): () => void {
    this.messages.push(`every ${milliseconds}`);
    this.run = run;
    return () => this.messages.push("stop");
  }

  async fire(): Promise<void> {
    await this.run?.();
  }
}
