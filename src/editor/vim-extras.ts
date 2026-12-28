import type { EditorKey, EditorScroll, EditorView } from "./draft-editor.ts";
import { firstNonBlankOf, lineStartsOf, matchOf, wordAt } from "./vim-text.ts";
import type { VimBuffer, VimEngine, VimMode } from "./vim-engine.ts";

const MOVING_MODES: VimMode[] = ["normal", "visual", "visual-line"];

const OPERATOR = /^\d*([dcy])$/;
const ESCAPE: EditorKey = { id: "escape" };
const PAGE_DOWN = ["1", "0", "j"];
const PAGE_UP = ["1", "0", "k"];
const SCROLL_TARGETS = new Map<string, "center" | "top" | "bottom">([
  ["z", "center"],
  ["t", "top"],
  ["b", "bottom"],
]);
const MARK_NAME = /^[a-z]$/;

type Waiting = "m" | "'" | "`" | "z";
type Search = { forward: boolean; query: string; missed: boolean; from: number; operator?: string };

export class VimExtras {
  private searching: Search | undefined;
  private last: { query: string; forward: boolean } | undefined;
  private waiting: Waiting | undefined;
  private readonly marks = new Map<string, number>();
  private scrolled: EditorScroll | undefined;

  constructor(
    private readonly buffer: VimBuffer,
    private readonly engine: VimEngine,
  ) {}

  search(): EditorView["search"] {
    if (!this.searching) return undefined;
    const { forward, query, missed } = this.searching;
    return { forward, query, missed };
  }

  scroll(): EditorScroll | undefined {
    return this.scrolled;
  }

  press(key: EditorKey): boolean {
    if (this.searching) {
      this.searchKey(this.searching, key);
      return true;
    }
    if (this.waiting === "z") {
      this.waiting = undefined;
      const to = SCROLL_TARGETS.get(key.printable ?? "");
      if (to) this.scrolled = { seq: this.nextSeq(), to };
      return true;
    }
    if (this.waiting) {
      this.markKey(this.waiting, key);
      return true;
    }
    if (!MOVING_MODES.includes(this.engine.mode())) return false;
    const operator = OPERATOR.exec(this.engine.pending())?.[1];
    if (operator && (key.printable === "/" || key.printable === "?")) {
      this.searching = { forward: key.printable === "/", query: "", missed: false, from: this.buffer.cursor, operator };
      return true;
    }
    if (operator && (key.printable === "n" || key.printable === "N")) {
      if (this.last) {
        const forward = key.printable === "n" ? this.last.forward : !this.last.forward;
        this.operatorRun(
          operator,
          this.buffer.cursor,
          matchOf(this.buffer.text, this.last.query, forward, this.buffer.cursor),
        );
      }
      return true;
    }
    if (this.engine.pending() !== "") return false;
    if (key.id === "ctrl+e" || key.id === "ctrl+y") {
      this.scrolled = { seq: this.nextSeq(), by: key.id === "ctrl+e" ? 1 : -1 };
      return true;
    }
    if (key.id === "ctrl+f" || key.id === "ctrl+b") {
      for (const command of key.id === "ctrl+f" ? PAGE_DOWN : PAGE_UP) {
        this.engine.handle({ id: command, printable: command });
      }
      this.scrolled = { seq: this.nextSeq(), to: key.id === "ctrl+f" ? "top" : "bottom" };
      return true;
    }
    switch (key.printable) {
      case "/":
      case "?":
        this.searching = { forward: key.printable === "/", query: "", missed: false, from: this.buffer.cursor };
        return true;
      case "n":
      case "N":
        if (this.last) this.jump(this.last.query, key.printable === "n" ? this.last.forward : !this.last.forward);
        return true;
      case "*":
      case "#": {
        const word = wordAt(this.buffer.text, this.buffer.cursor);
        if (word === undefined) return true;
        this.last = { query: word, forward: key.printable === "*" };
        this.jump(word, this.last.forward);
        return true;
      }
      case "H":
      case "M":
      case "L": {
        const starts = lineStartsOf(this.buffer.text);
        const line = { H: 0, M: Math.floor((starts.length - 1) / 2), L: starts.length - 1 }[key.printable];
        this.buffer.cursor = firstNonBlankOf(this.buffer.text, starts[line]);
        return true;
      }
      case "m":
      case "'":
      case "`":
      case "z":
        this.waiting = key.printable;
        return true;
      default:
        return false;
    }
  }

  private nextSeq(): number {
    return (this.scrolled?.seq ?? 0) + 1;
  }

  private operatorRun(operator: string, from: number, to: number): void {
    this.buffer.cursor = from;
    this.engine.handle(ESCAPE);
    if (to < 0 || to === from) return;
    this.buffer.cursor = to > from ? from : from - 1;
    this.engine.handle({ id: "v", printable: "v" });
    this.buffer.cursor = to > from ? to - 1 : to;
    this.engine.handle({ id: operator, printable: operator });
  }

  private markKey(waiting: "m" | "'" | "`", key: EditorKey): void {
    this.waiting = undefined;
    const name = key.printable ?? "";
    if (!MARK_NAME.test(name)) return;
    if (waiting === "m") {
      this.marks.set(name, this.buffer.cursor);
      return;
    }
    const mark = this.marks.get(name);
    if (mark === undefined) return;
    const at = Math.min(mark, this.buffer.text.length);
    const { text } = this.buffer;
    this.buffer.cursor = waiting === "`" ? at : firstNonBlankOf(text, text.slice(0, at).lastIndexOf("\n") + 1);
  }

  private searchKey(search: Search, key: EditorKey): void {
    if (key.id === "enter") {
      this.searching = undefined;
      if (search.query !== "") this.last = { query: search.query, forward: search.forward };
      if (search.operator) this.operatorRun(search.operator, search.from, search.missed ? -1 : this.buffer.cursor);
      return;
    }
    if (key.id === "escape") {
      this.buffer.cursor = search.from;
      this.searching = undefined;
      if (search.operator) this.engine.handle(ESCAPE);
      return;
    }
    if (key.id === "backspace") search.query = search.query.slice(0, -1);
    else if (key.printable !== undefined) search.query += key.printable;
    else return;
    const at = matchOf(this.buffer.text, search.query, search.forward, search.from);
    search.missed = search.query !== "" && at < 0;
    this.buffer.cursor = at < 0 ? search.from : at;
  }

  private jump(query: string, forward: boolean): void {
    const at = matchOf(this.buffer.text, query, forward, this.buffer.cursor);
    if (at >= 0) this.buffer.cursor = at;
  }
}
