import type { ExtensionTheme, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { IndicatorRow } from "./indicator.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { Placement } from "./stash-settings.ts";

type WidgetFactory = (
  host: Pick<ExtensionUiHost, "requestRender">,
  theme: Pick<ExtensionTheme, "fg">,
) => { render(width: number): readonly string[] };

type SurfaceContext = {
  ui: {
    setWidget(
      key: string,
      content: WidgetFactory | undefined,
      options?: { placement: "aboveEditor" | "belowEditor" },
    ): void;
  };
};

const WIDGET_KEY = "omp-stash";
const EDGE_COLOR = "warning";
const EDGE_MARK = "▌";
const WIDGET_PLACEMENT = { above: "aboveEditor", below: "belowEditor" } as const;

export class OmpIndicatorSurface {
  constructor(private readonly context: () => SurfaceContext) {}

  private rows: IndicatorRow[] = [];

  show(rows: IndicatorRow[], placement: Placement): void {
    this.rows = rows;
    this.context().ui.setWidget(
      WIDGET_KEY,
      (_host, theme) => ({
        render: () =>
          this.rows.map((row) => (placement === "above" ? `${theme.fg(EDGE_COLOR, EDGE_MARK)} ${row.text}` : row.text)),
      }),
      { placement: WIDGET_PLACEMENT[placement] },
    );
  }
}
