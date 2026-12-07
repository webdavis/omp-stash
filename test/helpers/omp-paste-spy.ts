const IMAGE_PATH = /\.png$/;

export class OmpPasteSpy {
  readonly messages: string[] = [];
  readonly attachments: string[] = [];
  text = "";
  cursor = 0;
  dropsPastes = false;

  context = () => ({
    ui: {
      pasteToEditor: (pasted: string): void => {
        this.messages.push(`pasteToEditor ${pasted}`);
        if (this.dropsPastes) return;
        if (IMAGE_PATH.test(pasted)) this.attachments.push(pasted);
        else this.type(pasted);
      },
      getEditorText: (): string => this.text,
      setEditorText: (text: string): void => {
        this.text = text;
        this.cursor = text.length;
      },
    },
  });

  private type(typed: string): void {
    this.text = this.text.slice(0, this.cursor) + typed + this.text.slice(this.cursor);
    this.cursor += typed.length;
  }
}
