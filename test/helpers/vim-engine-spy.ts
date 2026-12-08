import type { EditorKey } from "../../src/editor/draft-editor.ts";
import type { VimBuffer, VimEngine, VimEngines, VimMode } from "../../src/editor/vim-engine.ts";

export class VimEngineSpy implements VimEngine {
  readonly messages: string[] = [];
  buffer: VimBuffer = { text: "", cursor: 0 };
  selected: { from: number; to: number } | undefined;

  constructor(
    public currentMode: VimMode = "normal",
    private readonly taken: string[] = [],
    public currentPending = "",
  ) {}

  readonly engines: VimEngines = (buffer) => {
    this.buffer = buffer;
    return this;
  };

  mode(): VimMode {
    return this.currentMode;
  }

  pending(): string {
    return this.currentPending;
  }

  selection(): { from: number; to: number } | undefined {
    return this.selected;
  }

  handle(key: EditorKey): boolean {
    this.messages.push(`handle ${key.id} at ${this.buffer.cursor}`);
    return this.taken.includes(key.id);
  }

  typed(before: VimBuffer): void {
    this.messages.push(`typed after ${JSON.stringify(before.text)} at ${before.cursor}`);
  }
}
