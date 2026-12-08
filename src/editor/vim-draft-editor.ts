import type { DraftEditor, EditorKey, EditorView } from "./draft-editor.ts";
import { plainTyped } from "./plain-typing.ts";
import type { VimBuffer, VimEngine, VimEngines } from "./vim-engine.ts";

export class VimDraftEditor implements DraftEditor {
  private readonly buffer: VimBuffer;
  private readonly engine: VimEngine;

  constructor(text: string, engines: VimEngines) {
    this.buffer = { text, cursor: text.length };
    this.engine = engines(this.buffer);
  }

  view(): EditorView {
    return {
      text: this.buffer.text,
      cursor: this.buffer.cursor,
      mode: this.engine.mode(),
      pending: this.engine.pending(),
    };
  }

  press(key: EditorKey): void {
    if (this.engine.handle(key) || this.engine.mode() !== "insert") return;
    const before = { ...this.buffer };
    const typed = plainTyped(before, key);
    if (!typed) return;
    Object.assign(this.buffer, typed);
    this.engine.typed(before);
  }
}
