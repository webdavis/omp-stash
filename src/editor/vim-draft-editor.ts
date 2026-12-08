import type { DraftEditor, EditorKey, EditorView } from "./draft-editor.ts";
import { plainTyped } from "./plain-typing.ts";
import type { VimBuffer, VimEngine, VimEngines, VimMode } from "./vim-engine.ts";

const TYPING_MODES: VimMode[] = ["insert", "replace"];

export class VimDraftEditor implements DraftEditor {
  private readonly buffer: VimBuffer;
  private readonly engine: VimEngine;

  constructor(text: string, engines: VimEngines) {
    this.buffer = { text, cursor: text.length };
    this.engine = engines(this.buffer);
  }

  view(): EditorView {
    const selection = this.engine.selection();
    return {
      text: this.buffer.text,
      cursor: this.buffer.cursor,
      mode: this.engine.mode(),
      pending: this.engine.pending(),
      ...(selection && { selection }),
    };
  }

  press(key: EditorKey): void {
    if (key.pasted === undefined && (this.engine.handle(key) || !TYPING_MODES.includes(this.engine.mode()))) return;
    const before = { ...this.buffer };
    const typed = plainTyped(before, key);
    if (!typed) return;
    Object.assign(this.buffer, typed);
    this.engine.typed(before);
  }
}
