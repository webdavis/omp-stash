import type { ChangeMarker } from "./change-marker.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { ScopeFilter } from "./scope.ts";
import type { SessionKind } from "./session-kind.ts";
import type { Settings } from "./settings.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { Switch } from "./switch.ts";
import type { Ticker } from "./ticker.ts";

const POLL_INTERVAL_MS = 250;

export class IndicatorStoreObserver implements StoreObserver {
  private latestDraw = 0;
  private seen: string | undefined;
  private stopTicker: (() => void) | undefined;

  constructor(
    private readonly reader: DraftReader,
    private readonly scope: CurrentScope,
    private readonly settings: Settings,
    private readonly autoRestore: Switch,
    private readonly rows: IndicatorRows,
    private readonly surface: IndicatorSurface,
    private readonly kind: SessionKind,
    private readonly marker: ChangeMarker,
    private readonly ticker: Ticker,
  ) {}

  async start(): Promise<void> {
    this.stopTicker?.();
    if (!this.kind.isInteractiveMain()) return;
    this.seen = await this.scope
      .filter()
      .then((filter) => JSON.stringify([this.marker.changeMarker(), filter]))
      .catch(() => undefined);
    await this.changed();
    this.stopTicker = this.ticker.every(POLL_INTERVAL_MS, () => this.poll().catch(() => {}));
  }

  async changed(): Promise<void> {
    try {
      await this.draw();
    } catch {}
  }

  private async poll(): Promise<void> {
    const filter = await this.scope.filter();
    const state = JSON.stringify([this.marker.changeMarker(), filter]);
    if (state === this.seen) return;
    this.seen = state;
    await this.draw(filter);
  }

  private async draw(known?: ScopeFilter): Promise<void> {
    if (!this.kind.isInteractiveMain()) return;
    const draw = ++this.latestDraw;
    const filter = known ?? (await this.scope.filter());
    if (draw !== this.latestDraw) return;
    const settings = this.settings.current();
    const options = { view: settings.view, placement: settings.placement, listSize: settings.listSize };
    const rows = this.rows.rowsFor(
      {
        drafts: this.reader.list(filter, this.rows.draftsNeeded(options)),
        count: this.reader.count(filter),
        autoRestore: this.autoRestore.isOn(),
        stashKey: settings.stashKey,
        pickKey: settings.pickKey,
      },
      options,
    );
    if (rows.length === 0) this.surface.hide();
    else this.surface.show(rows, settings.placement);
  }
}
