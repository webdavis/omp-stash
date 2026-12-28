import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Ticker } from "../clock/ticker.ts";

type TickerContext = Pick<ExtensionContext, "setInterval" | "clearTimer">;

export class OmpTicker implements Ticker {
  constructor(private readonly context: () => TickerContext) {}

  every(milliseconds: number, run: () => void): () => void {
    const context = this.context();
    const timer = context.setInterval(run, milliseconds);
    return () => context.clearTimer(timer);
  }
}
