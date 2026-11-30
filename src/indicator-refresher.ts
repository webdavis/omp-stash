import type { ChangeMarker } from "./change-marker.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { SessionKind } from "./session-kind.ts";
import type { Settings } from "./settings.ts";
import type { Switch } from "./switch.ts";
import type { Ticker } from "./ticker.ts";

export class IndicatorRefresher {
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
    const filter = await this.scope.filter();
    const drafts = this.reader.list(filter, 2);
    const rows = this.rows.rowsFor(
      { drafts, count: 0, autoRestore: false, stashKey: "", pickKey: "" },
      { view: "list", placement: "above", listSize: 2 },
    );
    this.surface.show(rows, "above");
  }
}
