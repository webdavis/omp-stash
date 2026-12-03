type Factory = (
  host: { requestRender(): void },
  theme: { fg(token: string, text: string): string },
) => { render(width: number): readonly string[] };

export class OmpWidgetSpy {
  readonly messages: string[] = [];
  private factory: Factory | undefined;

  context = () => ({
    ui: {
      setWidget: (
        key: string,
        content: Factory | undefined,
        options?: { placement: "aboveEditor" | "belowEditor" },
      ): void => {
        this.messages.push(content ? `setWidget ${key} ${options?.placement}` : `setWidget ${key} removed`);
        this.factory = content;
      },
    },
  });

  drawn(width: number): readonly string[] {
    const host = { requestRender: () => this.messages.push("requestRender") };
    const theme = { fg: (token: string, text: string) => `<${token}>${text}</${token}>` };
    return this.factory!(host, theme).render(width);
  }
}
