import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { SessionKind } from "./session-kind.ts";
import type { Settings } from "./settings.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { Switch } from "./switch.ts";

export class IndicatorStoreObserver implements StoreObserver {
  private latestDraw = 0;

  constructor(
    private readonly reader: DraftReader,
    private readonly scope: CurrentScope,
    private readonly settings: Settings,
    private readonly autoRestore: Switch,
    private readonly rows: IndicatorRows,
    private readonly surface: IndicatorSurface,
    private readonly kind: SessionKind,
  ) {}

  async changed(): Promise<void> {
    try {
      await this.draw();
    } catch {}
  }

  private async draw(): Promise<void> {
    if (!this.kind.isInteractiveMain()) return;
    const draw = ++this.latestDraw;
    const filter = await this.scope.filter();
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
