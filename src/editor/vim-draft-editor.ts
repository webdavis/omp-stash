import type { DraftEditor, EditorKey, EditorView } from "./draft-editor.ts";
import { plainTyped } from "./plain-typing.ts";
import { VimExtras } from "./vim-extras.ts";
import type { VimBuffer, VimEngine, VimEngines, VimMode } from "./vim-engine.ts";

const TYPING_MODES: VimMode[] = ["insert", "replace"];

export class VimDraftEditor implements DraftEditor {
  private readonly buffer: VimBuffer;
  private readonly engine: VimEngine;
  private readonly extras: VimExtras;

  constructor(text: string, engines: VimEngines) {
    this.buffer = { text, cursor: text.length };
    this.engine = engines(this.buffer);
    this.extras = new VimExtras(this.buffer, this.engine);
  }

  view(): EditorView {
    const selection = this.engine.selection();
    const search = this.extras.search();
    const scroll = this.extras.scroll();
    return {
      text: this.buffer.text,
      cursor: this.buffer.cursor,
      mode: this.engine.mode(),
      pending: this.engine.pending(),
      ...(selection && { selection }),
      ...(search && { search }),
      ...(scroll && { scroll }),
    };
  }

  press(key: EditorKey): void {
    if (this.extras.press(key)) return;
    if (key.pasted === undefined && (this.engine.handle(key) || !TYPING_MODES.includes(this.engine.mode()))) return;
    const before = { ...this.buffer };
    const typed = plainTyped(before, key);
    if (!typed) return;
    Object.assign(this.buffer, typed);
    this.engine.typed(before);
  }

  replace(text: string): void {
    const before = { ...this.buffer };
    Object.assign(this.buffer, { text, cursor: Math.min(before.cursor, text.length) });
    this.engine.typed(before);
  }
}
