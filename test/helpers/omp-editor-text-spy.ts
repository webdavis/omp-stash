export class OmpEditorTextSpy {
  readonly messages: string[] = [];
  editorText = "";

  context = () => ({
    ui: {
      getEditorText: (): string => {
        this.messages.push("getEditorText");
        return this.editorText;
      },
      setEditorText: (text: string): void => {
        this.messages.push(`setEditorText ${text}`);
      },
    },
  });
}
