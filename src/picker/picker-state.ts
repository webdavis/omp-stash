import type { Draft } from "../draft/draft.ts";
import { lineEdited, lineTyped, type Line, type LineEdit } from "./line-edit.ts";
import type { PickerSnapshot } from "./picker.ts";
import { projectContextLabelOf } from "../place/project-context-label.ts";
import { relativeAgeOf } from "./relative-age.ts";
import { nextScope, type Scope } from "../draft/scope.ts";

export type PickerState = {
  readonly scope: Scope;
  readonly query: string;
  readonly cursor: number;
  readonly index: number;
  readonly deleted: readonly Draft[];
};

export function pickerStateFor(scope: Scope): PickerState {
  return { scope, query: "", cursor: 0, index: 0, deleted: [] };
}

export function visibleDrafts(state: PickerState, drafts: readonly Draft[]): Draft[] {
  return drafts.filter((draft) => !state.deleted.some((gone) => gone.id === draft.id));
}

export function selectedDraft(state: PickerState, rows: readonly Draft[]): Draft | undefined {
  return rows[positionOf(state, rows)];
}

export function selectionMoved(state: PickerState, by: number, rows: readonly Draft[]): PickerState {
  return { ...state, index: Math.max(0, Math.min(positionOf(state, rows) + by, rows.length - 1)) };
}

export function queryTyped(state: PickerState, text: string): PickerState {
  return withLine(state, lineTyped(lineOf(state), text));
}

export function queryEdited(state: PickerState, edit: LineEdit): PickerState {
  return withLine(state, lineEdited(lineOf(state), edit));
}

export function scopeCycled(state: PickerState): PickerState {
  return { ...state, scope: nextScope(state.scope), index: 0 };
}

export function selectedDeleted(state: PickerState, rows: readonly Draft[]): PickerState {
  const draft = selectedDraft(state, rows);
  return draft === undefined ? state : { ...state, deleted: [...state.deleted, draft] };
}

export function lastDeleteUndone(state: PickerState): PickerState {
  return { ...state, deleted: state.deleted.slice(0, state.deleted.length - 1) };
}

export function pickerSnapshotOf(
  state: PickerState,
  visible: readonly Draft[],
  rows: readonly Draft[],
  now: Date,
  home: string | undefined,
): PickerSnapshot {
  const position = positionOf(state, rows);
  return {
    scope: state.scope,
    query: state.query,
    cursor: state.cursor,
    empty: rows.length === 0 ? (visible.length === 0 ? "nothing stashed" : "no match") : undefined,
    rows: rows.map((draft, index) => ({
      text: draft.text,
      age: relativeAgeOf(draft.stashedAt, now),
      context: projectContextLabelOf(draft.origin, home),
      selected: index === position,
    })),
  };
}

function positionOf(state: PickerState, rows: readonly Draft[]): number {
  return Math.min(state.index, rows.length - 1);
}

function lineOf(state: PickerState): Line {
  return { text: state.query, cursor: state.cursor };
}

function withLine(state: PickerState, line: Line): PickerState {
  return { ...state, query: line.text, cursor: line.cursor, index: line.text === state.query ? state.index : 0 };
}
