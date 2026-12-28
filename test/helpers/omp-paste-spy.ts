export class OmpPasteSpy {
  readonly messages: string[] = [];
  text = "";
  cursor = 0;
  dropsPastes = false;

  context = () => ({
    ui: {
      pasteToEditor: (pasted: string): void => {
        this.messages.push(`pasteToEditor ${pasted}`);
        if (!this.dropsPastes) this.type(pasted);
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
