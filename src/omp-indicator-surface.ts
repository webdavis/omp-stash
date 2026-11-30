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
const EDGE_WIDTH = Bun.stringWidth(`${EDGE_MARK} `);
const ELLIPSIS = "…";
const GRAPHEMES = new Intl.Segmenter();

function cutToWidth(text: string, width: number): string {
  if (Bun.stringWidth(text) <= width) return text;
  let kept = "";
  for (const { segment } of GRAPHEMES.segment(text)) {
    if (Bun.stringWidth(kept + segment + ELLIPSIS) > width) break;
    kept += segment;
  }
  return kept + ELLIPSIS;
}

const WIDGET_PLACEMENT = { above: "aboveEditor", below: "belowEditor" } as const;

export class OmpIndicatorSurface implements IndicatorSurface {
  private rows: IndicatorRow[] = [];
  private placement: Placement | undefined;
  private host: Pick<ExtensionUiHost, "requestRender"> | undefined;

  constructor(private readonly context: () => SurfaceContext) {}

  show(rows: IndicatorRow[], placement: Placement): void {
    this.rows = rows;
    if (this.host && this.placement === placement) {
      this.host.requestRender();
      return;
    }
    this.placement = placement;
    this.context().ui.setWidget(
      WIDGET_KEY,
      (host, theme) => {
        this.host = host;
        return { render: (width) => this.rows.map((row) => this.draw(row, placement, theme, width)) };
      },
      { placement: WIDGET_PLACEMENT[placement] },
    );
  }

  hide(): void {
    this.host = undefined;
    this.context().ui.setWidget(WIDGET_KEY, undefined);
  }

  private draw(row: IndicatorRow, placement: Placement, theme: Pick<ExtensionTheme, "fg">, width: number): string {
    if (placement === "below") return cutToWidth(row.text, width);
    return `${theme.fg(EDGE_COLOR, EDGE_MARK)} ${cutToWidth(row.text, width - EDGE_WIDTH)}`;
  }
}
