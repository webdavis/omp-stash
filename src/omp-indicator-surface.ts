import type { ExtensionTheme, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";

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

export class OmpIndicatorSurface {
  constructor(private readonly context: () => SurfaceContext) {}
}
