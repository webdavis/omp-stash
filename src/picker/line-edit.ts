export type Line = { readonly text: string; readonly cursor: number };

export function lineTyped(line: Line, text: string): Line {
  return {
    text: line.text.slice(0, line.cursor) + text + line.text.slice(line.cursor),
    cursor: line.cursor + text.length,
  };
}
