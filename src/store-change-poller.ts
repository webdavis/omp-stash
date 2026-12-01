import type { ChangeMarker } from "./change-marker.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { SessionKind } from "./session-kind.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { Ticker } from "./ticker.ts";

const POLL_INTERVAL_MS = 250;

export class StoreChangePoller {
  private seen: string | undefined;
  private stopTicker: (() => void) | undefined;

  constructor(
    private readonly marker: ChangeMarker,
    private readonly scope: CurrentScope,
    private readonly observer: StoreObserver,
    private readonly ticker: Ticker,
    private readonly kind: SessionKind,
  ) {}

  async start(): Promise<void> {
    this.stopTicker?.();
    if (!this.kind.isInteractiveMain()) return;
    this.seen = await this.state().catch(() => undefined);
    await this.observer.changed();
    this.stopTicker = this.ticker.every(POLL_INTERVAL_MS, () => this.poll().catch(() => {}));
  }

  private async poll(): Promise<void> {
    const state = await this.state();
    if (state === this.seen) return;
    this.seen = state;
    await this.observer.changed();
  }

  private async state(): Promise<string> {
    return JSON.stringify([this.marker.changeMarker(), await this.scope.filter()]);
  }
}
