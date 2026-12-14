import { countGraphemes, diffInsertSession, offsetToPos, type VimInsertRecord } from "./omp-vim-state.ts";
import type { Overwrite } from "./overwrite.ts";
import type { Snapshot } from "./undo-history.ts";

// [0, leftEnd) is text from before the session on the left and [rightStart, length) on the right, so the gap is what
// the session typed; deletedBefore and deletedAfter count graphemes from before the session deleted around its start.
export type InsertSession = {
  readonly replace: boolean;
  readonly text: string;
  readonly cursor: number;
  readonly arrowed: boolean;
  readonly leftEnd: number;
  readonly rightStart: number;
  readonly deletedBefore: number;
  readonly deletedAfter: number;
  readonly tracked: boolean;
  readonly undoTaken: boolean;
  readonly overwrites: readonly Overwrite[];
};

export type Segment = { readonly record: VimInsertRecord; readonly afterArrow: boolean };

export function sessionStarted({ text, cursor }: Snapshot, replace: boolean, undoTaken: boolean): InsertSession {
  return {
    replace,
    text,
    cursor,
    arrowed: false,
    leftEnd: cursor,
    rightStart: cursor,
    deletedBefore: 0,
    deletedAfter: 0,
    tracked: true,
    undoTaken,
    overwrites: [],
  };
}

export function sessionMoved(session: InsertSession, at: Snapshot): InsertSession {
  return { ...sessionStarted(at, session.replace, false), arrowed: true };
}

export function sessionTyped(session: InsertSession, before: Snapshot, after: Snapshot): InsertSession {
  if (session.tracked && !session.replace) return tracked(session, before.text, after.text);
  // A line break typed in replace mode is part of what . overwrites with.
  if (session.replace && after.text.length === before.text.length + 1 && after.text[before.cursor] === "\n") {
    const at = offsetToPos(before.text.split("\n"), before.cursor);
    return { ...session, overwrites: [...session.overwrites, { line: at.line, col: at.col, removed: "", text: "\n" }] };
  }
  return session;
}

export function segmentOf(session: InsertSession, text: string): Segment | undefined {
  const record = recordOf(session, text);
  if (!session.arrowed) return { record, afterArrow: false };
  // An empty segment after an arrow keeps the earlier change, as Vim does.
  if (record.text !== "" || record.deleteBefore > 0 || record.deleteAfter > 0) return { record, afterArrow: true };
  return undefined;
}

function recordOf(session: InsertSession, text: string): VimInsertRecord {
  if (session.replace)
    return { deleteBefore: 0, deleteAfter: 0, text: session.overwrites.map((overwrite) => overwrite.text).join("") };
  if (!session.tracked) return diffInsertSession(session.text, session.cursor, text);
  return {
    deleteBefore: session.deletedBefore,
    deleteAfter: session.deletedAfter,
    text: text.slice(session.leftEnd, session.rightStart),
  };
}

function tracked(session: InsertSession, before: string, after: string): InsertSession {
  const max = Math.min(before.length, after.length);
  let p = 0;
  while (p < max && before.charCodeAt(p) === after.charCodeAt(p)) p++;
  let q = 0;
  while (q < max - p && before.charCodeAt(before.length - 1 - q) === after.charCodeAt(after.length - 1 - q)) q++;
  const removedEnd = before.length - q;
  const inserted = after.length - p - q;
  const leftCut = Math.max(0, Math.min(removedEnd, session.leftEnd) - p);
  const rightCut = Math.max(0, removedEnd - Math.max(p, session.rightStart));
  const typedCut = removedEnd - p - leftCut - rightCut;
  // An insertion inside text from before the session cannot be told from typed text; the final diff bounds it.
  if (inserted > 0 && p < session.leftEnd - leftCut) return { ...session, tracked: false };
  return {
    ...session,
    deletedBefore: session.deletedBefore + (leftCut > 0 ? countGraphemes(before.slice(p, p + leftCut)) : 0),
    deletedAfter:
      session.deletedAfter + (rightCut > 0 ? countGraphemes(before.slice(removedEnd - rightCut, removedEnd)) : 0),
    leftEnd: session.leftEnd - leftCut,
    rightStart: session.rightStart - leftCut - typedCut + inserted,
  };
}
