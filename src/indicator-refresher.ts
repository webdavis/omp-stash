import type { ChangeMarker } from "./change-marker.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { SessionKind } from "./session-kind.ts";
import type { Settings } from "./settings.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { Switch } from "./switch.ts";
import type { Ticker } from "./ticker.ts";

const POLL_INTERVAL_MS = 250;

export class IndicatorRefresher implements StoreObserver {
  constructor(
    private readonly reader: DraftReader,
    private readonly marker: ChangeMarker,
    private readonly scope: CurrentScope,
    private readonly settings: Settings,
    private readonly autoRestore: Switch,
    private readonly rows: IndicatorRows,
    private readonly surface: IndicatorSurface,
    private readonly ticker: Ticker,
    private readonly kind: SessionKind,
  ) {}

  async start(): Promise<void> {
    await this.draw();
    this.ticker.every(POLL_INTERVAL_MS, () => undefined);
  }

  async changed(): Promise<void> {
    await this.draw();
  }

  private async draw(): Promise<void> {
    const filter = await this.scope.filter();
    const drafts = this.reader.list(
      filter,
      this.settings.current().view === "list" ? this.settings.current().listSize : 1,
    );
    const settings = this.settings.current();
    const rows = this.rows.rowsFor(
      {
        drafts,
        count: this.reader.count(filter),
        autoRestore: this.autoRestore.isOn(),
        stashKey: settings.stashKey,
        pickKey: settings.pickKey,
      },
      { view: settings.view, placement: settings.placement, listSize: settings.listSize },
    );
    if (rows.length === 0) this.surface.hide();
    else this.surface.show(rows, settings.placement);
  }
}
