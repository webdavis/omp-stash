export class OmpPasteSpy {
  readonly messages: string[] = [];

  context = () => ({
    ui: {
      pasteToEditor: (text: string): void => {
        this.messages.push(`pasteToEditor ${text}`);
      },
    },
  });
}
