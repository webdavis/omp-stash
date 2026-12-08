import type { ExternalEditor, Suspend } from "../../src/picker/external-editor.ts";

export class ExternalEditorSpy implements ExternalEditor {
  readonly messages: string[] = [];

  constructor(private readonly answer: (string | undefined)[] | "no editor" = []) {}

  async edit(texts: string[], suspend: Suspend): Promise<(string | undefined)[] | "no editor"> {
    this.messages.push(`edit ${JSON.stringify(texts)}`);
    return suspend(async () => this.answer);
  }
}
