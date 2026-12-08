import { firstNonBlank, type VimCommand } from "./omp-vim-state.ts";
import { changed, type VimEdit } from "./vim-edit.ts";

const LEADING_SPACES = /^ */;

export function indented(edit: VimEdit, { fromLine, toLine, out }: Extract<VimCommand, { kind: "indent" }>): VimEdit {
  const { lines } = edit.buffer;
  const first = Math.max(0, Math.min(fromLine, lines.length - 1));
  const last = Math.max(first, Math.min(toLine, lines.length - 1));
  const next = lines.map((text, line) => (line < first || line > last ? text : shifted(text, out)));
  const atFirst = { ...edit, buffer: { lines, cursorLine: first, cursorCol: firstNonBlank(lines[first] ?? "") } };
  if (next.every((text, line) => text === lines[line])) return atFirst;
  return changed(atFirst, { lines: next, cursorLine: first, cursorCol: firstNonBlank(next[first] ?? "") });
}

// Two spaces, not Vim's shiftwidth of 8; a leading tab shifts by one tab. Empty lines stay empty.
function shifted(text: string, out: boolean): string {
  if (!out) return text.length === 0 ? text : (text.startsWith("\t") ? "\t" : "  ") + text;
  if (text.startsWith("\t")) return text.slice(1);
  return text.slice(Math.min(2, LEADING_SPACES.exec(text)?.[0].length ?? 0));
}
