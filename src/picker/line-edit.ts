export type Line = { readonly text: string; readonly cursor: number };
export type LineTarget = "left" | "right" | "word-left" | "word-right" | "start" | "end";
export type LineEdit = { readonly to: LineTarget; readonly cut?: true };

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const WORD_BEFORE = /\S+\s*$/;
const WORD_AFTER = /^\s*\S+/;

export function lineTyped(line: Line, text: string): Line {
  const typed = line.text.slice(0, line.cursor) + text + line.text.slice(line.cursor);
  return atCharacterEdge(typed, line.cursor + text.length);
}

export function lineEdited(line: Line, edit: LineEdit): Line {
  const target = offsetOf(line, edit.to);
  if (!edit.cut) return { ...line, cursor: target };
  const from = Math.min(line.cursor, target);
  return { text: line.text.slice(0, from) + line.text.slice(Math.max(line.cursor, target)), cursor: from };
}

function atCharacterEdge(text: string, cursor: number): Line {
  const under = GRAPHEMES.segment(text).containing(cursor);
  return { text, cursor: !under || under.index === cursor ? cursor : under.index + under.segment.length };
}

function offsetOf({ text, cursor }: Line, to: LineTarget): number {
  const characters = GRAPHEMES.segment(text);
  const under = characters.containing(cursor);
  switch (to) {
    case "start":
      return 0;
    case "end":
      return text.length;
    case "left":
      return characters.containing(cursor - 1)?.index ?? 0;
    case "right":
      return under ? under.index + under.segment.length : text.length;
    case "word-left":
      return Math.max(0, text.slice(0, cursor).search(WORD_BEFORE));
    case "word-right":
      return cursor + (WORD_AFTER.exec(text.slice(cursor))?.[0].length ?? text.length - cursor);
  }
}
