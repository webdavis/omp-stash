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

export class OmpIndicatorSurface {
  constructor(private readonly context: () => SurfaceContext) {}

  private rows: IndicatorRow[] = [];

  show(rows: IndicatorRow[], placement: Placement): void {
    this.rows = rows;
    this.context().ui.setWidget(
      WIDGET_KEY,
      (_host, theme) => ({
        render: (width) =>
          this.rows.map((row) =>
            placement === "above"
              ? `${theme.fg(EDGE_COLOR, EDGE_MARK)} ${cutToWidth(row.text, width - EDGE_WIDTH)}`
              : cutToWidth(row.text, width),
          ),
      }),
      { placement: WIDGET_PLACEMENT[placement] },
    );
  }
}
