export type Snapshot = { readonly text: string; readonly cursor: number };
export type History = { readonly undo: readonly Snapshot[]; readonly redo: readonly Snapshot[] };
export type HistoryStep = { readonly history: History; readonly snapshot: Snapshot };

const UNDO_LIMIT = 200;

export const NO_HISTORY: History = { undo: [], redo: [] };

export function pushed(history: History, before: Snapshot): History {
  return { undo: limited([...history.undo, before]), redo: [] };
}

export function undone(history: History, current: Snapshot): HistoryStep | undefined {
  const snapshot = history.undo.at(-1);
  if (!snapshot) return undefined;
  return {
    snapshot,
    history: { undo: history.undo.slice(0, -1), redo: [...history.redo, { ...current, cursor: snapshot.cursor }] },
  };
}

export function redone(history: History, current: Snapshot): HistoryStep | undefined {
  const snapshot = history.redo.at(-1);
  if (!snapshot) return undefined;
  return {
    snapshot,
    history: {
      undo: limited([...history.undo, { ...current, cursor: snapshot.cursor }]),
      redo: history.redo.slice(0, -1),
    },
  };
}

function limited(undo: readonly Snapshot[]): readonly Snapshot[] {
  return undo.length > UNDO_LIMIT ? undo.slice(-UNDO_LIMIT) : undo;
}
