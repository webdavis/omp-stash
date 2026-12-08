import type { Clipboard } from "../clipboard/clipboard.ts";
import type { EditorKey } from "../editor/draft-editor.ts";
import type { VimBuffer as Draft, VimEngine, VimMode } from "../editor/vim-engine.ts";
import { flatten, type VimBuffer, type VimCommand, VimState, visualRange } from "./omp-vim-state.ts";
import { segmentOf, sessionMoved, sessionStarted, sessionTyped, type InsertSession } from "./insert-session.ts";
import { clamped } from "./moved.ts";
import { overwriteTakenBack, overwritten } from "./overwrite.ts";
import { clipboardLoaded, NO_REGISTERS, type Registers } from "./registers.ts";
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
const CLIPBOARD_REGISTER = /^[+*]$/;

const typing = (mode: VimMode): boolean => mode === "insert" || mode === "replace";

export class OmpVimEngine implements VimEngine {
  private readonly vim = new VimState();
  private registers: Registers = NO_REGISTERS;
  private history: History = NO_HISTORY;
  private session: InsertSession | undefined;
  private overwriting = false;
  private clipboardStores = 0;

  constructor(
    private readonly draft: Draft,
    startMode: () => "insert" | "normal",
    private readonly clipboard: Clipboard,
    private readonly everyYank: () => boolean,
  ) {
    this.vim.begin(startMode());
    if (this.vim.mode === "insert") this.session = sessionStarted(draft, false, false);
    else this.commit(clamped(this.lines(), "normal"));
    this.clipboardRead(["+", "*"]);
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
    if (mode === "replace") {
      if (key.id === "backspace" || key.id === "shift+backspace") {
        this.overwriteTakenBack();
        return true;
      }
      if (text && !CHORD.test(key.id)) {
        for (const grapheme of graphemesOf(text)) this.overwrite(grapheme);
        return true;
      }
    }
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
    let offset = 0;
    for (const grapheme of graphemesOf(text)) {
      if (this.vim.mode === "replace") this.overwrite(grapheme);
      // A command entered insert mode part-way through a run of keys: the rest is typed.
      else if (!this.run(grapheme)) return this.typedRun(text.slice(offset));
      offset += grapheme.length;
    }
    return true;
  }

  typed(before: Draft): void {
    const after = { text: this.draft.text, cursor: this.draft.cursor };
    const session = this.session;
    if (after.text === before.text) {
      if (session && after.cursor !== before.cursor) this.segmentEnded(session);
      return;
    }
    this.overwriting = false;
    if (!session?.undoTaken) this.history = pushed(this.history, before);
    if (session) this.session = { ...sessionTyped(session, before, after), undoTaken: true };
  }

  private run(key: string): boolean {
    const before = this.vim.mode;
    const registerBefore = this.vim.register;
    const buffer = this.lines();
    const commands = this.vim.handleKey(key, buffer);
    if (commands === null) return false;
    const register = this.vim.register;
    if (register !== null && register !== registerBefore && CLIPBOARD_REGISTER.test(register))
      this.clipboardRead([register]);
    const undoTaken = this.session?.undoTaken ?? false;
    if (typing(before) && !typing(this.vim.mode)) this.sessionEnded();
    const edit = applied(
      { buffer, registers: this.registers, history: this.history, undoTaken, revised: false },
      commands,
      { mode: this.vim.mode, lastInsert: this.vim.lastInsert },
    );
    this.copied(commands, edit.registers);
    this.registers = edit.registers;
    this.history = edit.history;
    this.commit(edit.buffer);
    if (edit.revised) this.vim.commitChange();
    else this.vim.discardChange();
    if (edit.revised || commands.some((command) => command.kind === "mode")) this.overwriting = false;
    const now = this.vim.mode;
    if (!typing(before) && typing(now)) this.session = sessionStarted(this.draft, now === "replace", edit.undoTaken);
    else if (this.session) this.session = { ...this.session, undoTaken: edit.undoTaken };
    if (this.session && (before === "replace" || now === "replace")) this.session = { ...this.session, overwrites: [] };
    return true;
  }

  // The clipboard is read ahead, while a draft opens and when "+ or "* is named, because a put cannot wait for it.
  private clipboardRead(names: readonly string[]): void {
    const stores = this.clipboardStores;
    void this.clipboard.read().then((text) => {
      if (text === "" || stores !== this.clipboardStores) return;
      this.registers = names.reduce((registers, name) => clipboardLoaded(registers, name, text), this.registers);
    });
  }

  private copied(commands: readonly VimCommand[], registers: Registers): void {
    const store = commands.find((command) => command.kind === "yank" || command.kind === "delete");
    const entry = registers.unnamed;
    if (!store || !entry || entry === this.registers.unnamed) return;
    const named = store.register !== undefined && CLIPBOARD_REGISTER.test(store.register);
    if (named) this.clipboardStores++;
    if (named || (store.kind === "yank" && this.everyYank()))
      this.clipboard.copy(entry.linewise ? `${entry.text}\n` : entry.text);
  }

  private typedRun(text: string): true {
    const before = { text: this.draft.text, cursor: this.draft.cursor };
    this.draft.text = before.text.slice(0, before.cursor) + text + before.text.slice(before.cursor);
    this.draft.cursor = before.cursor + text.length;
    this.typed(before);
    return true;
  }

  private overwrite(grapheme: string): void {
    const session = this.session;
    if (!session) return;
    const buffer = this.lines();
    const { buffer: next, overwrite } = overwritten(buffer, grapheme);
    if (!session.undoTaken) this.history = pushed(this.history, flatten(buffer));
    this.session = { ...session, undoTaken: true, overwrites: [...session.overwrites, overwrite] };
    this.commit(next);
    this.overwriting = true;
  }

  private overwriteTakenBack(): void {
    const session = this.session;
    if (!session) return;
    const last = session.overwrites.at(-1);
    if (!this.overwriting || !last) {
      if (!this.overwriting) this.session = { ...session, overwrites: [] };
      return;
    }
    const restored = overwriteTakenBack(this.lines(), last);
    if (restored === "elsewhere") return;
    this.session = { ...session, overwrites: session.overwrites.slice(0, -1) };
    if (restored !== "gone") this.commit(restored);
  }

  // A cursor move while typing closes the segment . repeats and starts a fresh one where the cursor went.
  private segmentEnded(session: InsertSession): void {
    this.recorded(session);
    this.vim.cancelInsertRepeat();
    this.overwriting = false;
    this.session = sessionMoved(session, { text: this.draft.text, cursor: this.draft.cursor });
  }

  private sessionEnded(): void {
    if (this.session) this.recorded(this.session);
    this.session = undefined;
  }

  private recorded(session: InsertSession): void {
    const segment = segmentOf(session, this.draft.text);
    if (segment) this.vim.recordInsert(segment.record, segment.afterArrow);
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
