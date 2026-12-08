import type { VimCommand } from "./omp-vim-state.ts";
import { changed, type VimEdit } from "./vim-edit.ts";

const INDENT = /^[ \t]*/;

export function joined(
  edit: VimEdit,
  { fromLine, lines: count, spaces }: Extract<VimCommand, { kind: "join" }>,
): VimEdit {
  const { lines } = edit.buffer;
  const start = Math.max(0, Math.min(fromLine, lines.length - 1));
  const last = Math.min(start + Math.max(count, 2) - 1, lines.length - 1);
  if (last <= start) return edit;
  let text = lines[start] ?? "";
  let cursor = text.length;
  for (const raw of lines.slice(start + 1, last + 1)) {
    const next = spaces ? raw.slice(INDENT.exec(raw)?.[0].length ?? 0) : raw;
    // Vim leaves the cursor on the last seam it made.
    cursor = text.length;
    text += seamOf(text, next, spaces) + next;
  }
  return changed(edit, {
    lines: [...lines.slice(0, start), text, ...lines.slice(last + 1)],
    cursorLine: start,
    cursorCol: cursor,
  });
}

// No space after whitespace, before `)`, or for an empty line; two after `.!?`.
function seamOf(left: string, right: string, spaces: boolean): string {
  if (!spaces || left.length === 0 || right.length === 0 || /[ \t]$/.test(left) || right.startsWith(")")) return "";
  return /[.!?]$/.test(left) ? "  " : " ";
}
