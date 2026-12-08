import type { EditorKey, EditorView } from "./draft-editor.ts";
import type { VimBuffer, VimEngine } from "./vim-engine.ts";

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
    if (this.engine.mode() !== "normal" || this.engine.pending() !== "") return false;
    if (key.printable !== "/") return false;
    this.searching = { forward: true, query: "", missed: false, from: this.buffer.cursor };
    return true;
  }

  private searchKey(search: Search, key: EditorKey): void {
    if (key.id === "enter") {
      this.searching = undefined;
      return;
    }
    if (key.printable === undefined) return;
    search.query += key.printable;
    const at = this.find(search.query, search.from);
    search.missed = at < 0;
    this.buffer.cursor = at < 0 ? search.from : at;
  }

  private find(query: string, from: number): number {
    const text = this.buffer.text.toLowerCase();
    const wanted = query.toLowerCase();
    const after = text.indexOf(wanted, from + 1);
    return after >= 0 ? after : text.indexOf(wanted);
  }
}
