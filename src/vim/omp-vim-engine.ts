import type { EditorKey } from "../editor/draft-editor.ts";
import type { VimBuffer as Draft, VimEngine, VimMode } from "../editor/vim-engine.ts";
import { flatten, type VimBuffer, VimState, visualRange } from "./omp-vim-state.ts";
import { clamped } from "./moved.ts";
import { NO_REGISTERS, type Registers } from "./registers.ts";
import { NO_HISTORY, pushed, type History } from "./undo-history.ts";
import { applied } from "./vim-applied.ts";
import { graphemesOf, linesOf, offsetOf } from "./vim-lines.ts";

// Named keys normal and visual modes read as motions instead of edits.
const NAV_KEYS: Record<string, string | undefined> = {
  up: "k",
  down: "j",
  left: "h",
  right: "l",
  home: "0",
  end: "$",
  backspace: "h",
  delete: "x",
  space: "l",
};
const CHORD = /^(?:ctrl|alt|super)\+/;
const AWAITING_A_CHARACTER = /[fFtTr]$/;

export class OmpVimEngine implements VimEngine {
  private readonly vim = new VimState();
  private registers: Registers = NO_REGISTERS;
  private history: History = NO_HISTORY;

  constructor(
    private readonly draft: Draft,
    startMode: () => "insert" | "normal",
  ) {
    this.vim.begin(startMode());
    if (this.vim.mode !== "insert") this.commit(clamped(this.lines(), "normal"));
  }

  mode(): VimMode {
    return this.vim.mode;
  }

  pending(): string {
    return this.vim.pendingText;
  }

  selection(): { from: number; to: number } | undefined {
    const anchor = this.vim.anchor;
    if (!this.vim.visual || anchor === null) return undefined;
    const buffer = this.lines();
    const { from, to } = visualRange(buffer, anchor, this.vim.mode === "visual-line");
    return { from: offsetOf(buffer.lines, from), to: offsetOf(buffer.lines, to) };
  }

  handle(key: EditorKey): boolean {
    // Kitty and modifyOtherKeys send ctrl+[ as a modified key rather than as escape.
    if (key.id === "escape" || key.id === "ctrl+[") return this.run("escape");
    const mode = this.vim.mode;
    if (mode === "insert") return false;
    const text = key.printable;
    // f, t and r wait for a character: space is that character; arrows and other named keys cancel.
    const awaiting = AWAITING_A_CHARACTER.test(this.vim.pendingText);
    if (awaiting && key.id === "space") return this.run(" ");
    const mapped = NAV_KEYS[key.id];
    if (awaiting && mapped !== undefined) return this.run("escape");
    if (mapped !== undefined) return this.run(mapped);
    if (key.id === "ctrl+r" && mode === "normal" && !awaiting) return this.run("ctrl+r");
    // A half-typed command is cancelled first so it cannot swallow the key after a chord vim leaves to the picker.
    if (!text || CHORD.test(key.id)) {
      if (this.vim.pending) this.run("escape");
      return false;
    }
    for (const grapheme of graphemesOf(text)) this.run(grapheme);
    return true;
  }

  typed(before: Draft): void {
    if (this.draft.text !== before.text) this.history = pushed(this.history, before);
  }

  private run(key: string): boolean {
    const buffer = this.lines();
    const commands = this.vim.handleKey(key, buffer);
    if (commands === null) return false;
    const edit = applied(
      { buffer, registers: this.registers, history: this.history, undoTaken: false, revised: false },
      commands,
      { mode: this.vim.mode, lastInsert: this.vim.lastInsert },
    );
    this.registers = edit.registers;
    this.history = edit.history;
    this.commit(edit.buffer);
    if (edit.revised) this.vim.commitChange();
    else this.vim.discardChange();
    return true;
  }

  private lines(): VimBuffer {
    return linesOf(this.draft.text, this.draft.cursor);
  }

  private commit(buffer: VimBuffer): void {
    const { text, cursor } = flatten(buffer);
    this.draft.text = text;
    this.draft.cursor = cursor;
  }
}
