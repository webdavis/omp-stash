import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";

type TickerContext = Pick<ExtensionContext, "setInterval" | "clearTimer">;

export class OmpTicker {
  constructor(private readonly context: () => TickerContext) {}
}
