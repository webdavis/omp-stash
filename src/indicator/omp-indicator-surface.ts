import type { ExtensionTheme, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { IndicatorRow } from "./indicator.ts";
import type { IndicatorSurface } from "./indicator-surface.ts";
import type { Placement } from "../settings/stash-settings.ts";
import type { TextCutter } from "../picker/text-cutter.ts";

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
const LEAD_COLOR = "dim";
const WIDGET_PLACEMENT = { above: "aboveEditor", below: "belowEditor" } as const;

export class OmpIndicatorSurface implements IndicatorSurface {
  private rows: IndicatorRow[] = [];
  private placement: Placement | undefined;
  private host: Pick<ExtensionUiHost, "requestRender"> | undefined;

  constructor(
    private readonly context: () => SurfaceContext,
    private readonly cutter: TextCutter,
  ) {}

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
    if (row.kind === "blank") return "";
    const marks: [color: string, text: string][] = [];
    if (placement === "above") marks.push([EDGE_COLOR, EDGE_MARK]);
    if (row.lead !== undefined) marks.push([LEAD_COLOR, row.lead]);
    const room = width - this.cutter.widthOf(marks.map(([, text]) => `${text} `).join(""));
    return [...marks.map(([color, text]) => theme.fg(color, text)), this.cutter.cut(row.text, room)].join(" ");
  }
}
