import { firstNonBlank, nextGraphemeStart, type VimBuffer, type VimCommand } from "./omp-vim-state.ts";
import { registerNamed, type Register } from "./registers.ts";
import { changed, type VimEdit } from "./vim-edit.ts";

export function pasted(edit: VimEdit, command: Extract<VimCommand, { kind: "paste" }>): VimEdit {
  const entry = registerNamed(edit.registers, command.register);
  if (!entry) return edit;
  return changed(edit, (entry.linewise ? linesPut : textPut)(edit.buffer, entry, command));
}

function linesPut(
  { lines, cursorLine }: VimBuffer,
  entry: Register,
  { after, count, cursorAfter }: Extract<VimCommand, { kind: "paste" }>,
): VimBuffer {
  const at = after ? cursorLine + 1 : cursorLine;
  const put = Array.from({ length: count }, () => entry.text.split("\n")).flat();
  const next = [...lines.slice(0, at), ...put, ...lines.slice(at)];
  if (cursorAfter) return { lines: next, cursorLine: Math.min(at + put.length, next.length - 1), cursorCol: 0 };
  return { lines: next, cursorLine: at, cursorCol: firstNonBlank(next[at] ?? "") };
}

function textPut(
  { lines, cursorLine, cursorCol }: VimBuffer,
  entry: Register,
  { after, count, cursorAfter }: Extract<VimCommand, { kind: "paste" }>,
): VimBuffer {
  const line = lines[cursorLine] ?? "";
  const text = entry.text.repeat(count);
  const at = after ? nextGraphemeStart(line, cursorCol) : cursorCol;
  const pieces = (line.slice(0, at) + text + line.slice(at)).split("\n");
  const next = [...lines.slice(0, cursorLine), ...pieces, ...lines.slice(cursorLine + 1)];
  if (cursorAfter) {
    const tail = text.slice(text.lastIndexOf("\n") + 1);
    return {
      lines: next,
      cursorLine: cursorLine + pieces.length - 1,
      cursorCol: (pieces.length > 1 ? 0 : at) + tail.length,
    };
  }
  // A one-line put leaves the cursor on its last character, a multi-line one at its start.
  return { lines: next, cursorLine, cursorCol: pieces.length > 1 ? at : at + text.length - 1 };
}
