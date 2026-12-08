import type { EditorKey, EditorView } from "./draft-editor.ts";
import type { VimBuffer, VimEngine, VimMode } from "./vim-engine.ts";

const MOVING_MODES: VimMode[] = ["normal", "visual", "visual-line"];

type Search = { forward: boolean; query: string; missed: boolean; from: number };

export class VimExtras {
  private searching: Search | undefined;

  constructor(
    private readonly buffer: VimBuffer,
    private readonly engine: VimEngine,
  ) {}

  search(): EditorView["search"] {
    if (!this.searching) return undefined;
    const { forward, query, missed } = this.searching;
    return { forward, query, missed };
  }

  press(key: EditorKey): boolean {
    if (this.searching) {
      this.searchKey(this.searching, key);
      return true;
    }
    if (!MOVING_MODES.includes(this.engine.mode()) || this.engine.pending() !== "") return false;
    if (key.printable !== "/" && key.printable !== "?") return false;
    this.searching = { forward: key.printable === "/", query: "", missed: false, from: this.buffer.cursor };
    return true;
  }

  private searchKey(search: Search, key: EditorKey): void {
    if (key.id === "enter") {
      this.searching = undefined;
      return;
    }
    if (key.id === "escape") {
      this.buffer.cursor = search.from;
      this.searching = undefined;
      return;
    }
    if (key.id === "backspace") search.query = search.query.slice(0, -1);
    else if (key.printable !== undefined) search.query += key.printable;
    else return;
    const at = this.find(search.query, search.forward, search.from);
    search.missed = search.query !== "" && at < 0;
    this.buffer.cursor = at < 0 ? search.from : at;
  }

  private find(query: string, forward: boolean, from: number): number {
    if (query === "") return -1;
    const text = this.buffer.text.toLowerCase();
    const wanted = query.toLowerCase();
    if (forward) {
      const after = text.indexOf(wanted, from + 1);
      return after >= 0 ? after : text.indexOf(wanted);
    }
    const before = from > 0 ? text.lastIndexOf(wanted, from - 1) : -1;
    return before >= 0 ? before : text.lastIndexOf(wanted);
  }
}
