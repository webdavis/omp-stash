type Canvas = {
  paint(width: number): readonly string[];
  onKey(key: { id: string; text?: string; kind?: "press" | "repeat" | "release" }): boolean;
};

export class OmpOverlaySpy {
  readonly messages: string[] = [];
  private factory:
    | ((
        host: { requestRender(): void },
        theme: { fg(color: string, text: string): string },
        keybindings: unknown,
        done: (result: void) => void,
      ) => Canvas)
    | undefined;

  context = () => ({
    ui: {
      custom: (factory: NonNullable<OmpOverlaySpy["factory"]>, options?: { overlay?: boolean }): Promise<void> => {
        this.messages.push(`custom overlay ${options?.overlay}`);
        this.factory = factory;
        return new Promise((resolve) => (this.closeOverlay = resolve));
      },
    },
  });

  private closeOverlay: () => void = () => {};

  canvas = (props: Canvas): Canvas => props;

  mount(): Canvas {
    const host = { requestRender: () => this.messages.push("requestRender") };
    return this.factory!(host, { fg: (color: string, text: string) => `[${color}]${text}` }, undefined, () => {
      this.messages.push("done");
      this.closeOverlay();
    });
  }
}
