import type { Draft } from "../draft/draft.ts";
import { lineEdited, lineTyped, type Line, type LineEdit } from "../editor/line-edit.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { Ranked } from "./draft-ranker.ts";
import { projectContextOf } from "../place/project-context.ts";
import { exactTimeOf } from "./exact-time.ts";
import { matchingLineOf } from "./matching-line.ts";
import { homePathLabelOf } from "../place/home-path-label.ts";
import { relativeAgeOf } from "./relative-age.ts";
import { nextScope, type Scope } from "../draft/scope.ts";

export type PickerState = {
  readonly scope: Scope;
  readonly query: string;
  readonly cursor: number;
  readonly index: number;
  readonly deleted: readonly Draft[];
  readonly marked: readonly number[];
  readonly help: boolean;
  readonly preview: boolean;
  readonly raw: boolean;
  readonly previewScroll?: { readonly id: number; readonly by: number };
};
export type PickerList = { readonly drafts: Draft[]; readonly scopes: PickerSnapshot["scopes"] };

export function pickerStateFor(scope: Scope, preview = true): PickerState {
  return { scope, query: "", cursor: 0, index: 0, deleted: [], marked: [], help: false, preview, raw: false };
}

export function selectedDraft(state: PickerState, rows: readonly Draft[]): Draft | undefined {
  const draft = rows[positionOf(state, rows)];
  return draft === undefined || isDeleted(state, draft) ? undefined : draft;
}

export function actedOnDrafts(state: PickerState, rows: readonly Draft[]): Draft[] {
  if (state.marked.length === 0) {
    const draft = selectedDraft(state, rows);
    return draft ? [draft] : [];
  }
  return rows.filter((draft) => state.marked.includes(draft.id) && !isDeleted(state, draft));
}

function isDeleted(state: PickerState, draft: Draft): boolean {
  return state.deleted.some((gone) => gone.id === draft.id);
}

export function selectionMoved(state: PickerState, by: number, rows: readonly Draft[]): PickerState {
  return { ...state, index: Math.max(0, Math.min(positionOf(state, rows) + by, rows.length - 1)) };
}

export function chosenMarked(state: PickerState, rows: readonly Draft[]): PickerState {
  const draft = selectedDraft(state, rows);
  const marked =
    draft === undefined
      ? state.marked
      : state.marked.includes(draft.id)
        ? state.marked.filter((id) => id !== draft.id)
        : [...state.marked, draft.id];
  return selectionMoved({ ...state, marked }, 1, rows);
}

export function rowChosen(state: PickerState, index: number): PickerState {
  return { ...state, index };
}

export function draftChosen(state: PickerState, id: number, rows: readonly Draft[]): PickerState {
  const index = rows.findIndex((draft) => draft.id === id);
  return index < 0 ? state : { ...state, index };
}

export function goneMarksForgotten(state: PickerState, drafts: readonly Draft[]): PickerState {
  return { ...state, marked: state.marked.filter((id) => drafts.some((draft) => draft.id === id)) };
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

export function scopeChosen(state: PickerState, scope: Scope): PickerState {
  return { ...state, scope, index: 0 };
}

export function helpToggled(state: PickerState): PickerState {
  return { ...state, help: !state.help };
}

export function previewToggled(state: PickerState): PickerState {
  return { ...state, preview: !state.preview };
}

export function previewOpened(state: PickerState): PickerState {
  return { ...state, preview: true };
}

export function rawToggled(state: PickerState): PickerState {
  return { ...state, raw: !state.raw };
}

export function previewScrolled(state: PickerState, by: number, rows: readonly Draft[], max: number): PickerState {
  const draft = rows[positionOf(state, rows)];
  if (draft === undefined) return state;
  const from = scrollOf(state, draft);
  return { ...state, previewScroll: { id: draft.id, by: Math.max(0, Math.min(from + by, max)) } };
}

export function selectedDeleted(state: PickerState, rows: readonly Draft[]): PickerState {
  const drafts = actedOnDrafts(state, rows);
  return drafts.length === 0 ? state : { ...state, deleted: [...state.deleted, ...drafts], marked: [] };
}

export function lastDeleteUndone(state: PickerState): PickerState {
  return { ...state, deleted: state.deleted.slice(0, state.deleted.length - 1) };
}

export function pickerSnapshotOf(
  state: PickerState,
  list: PickerList,
  rows: readonly Ranked[],
  now: Date,
  home: string | undefined,
): PickerSnapshot {
  const position = positionOf(state, rows);
  const shown = rows.map(({ draft, hits }, index) => {
    const line = matchingLineOf(draft.text, hits);
    return {
      text: draft.text,
      age: relativeAgeOf(draft.stashedAt, now),
      ...projectContextOf(draft.origin, home),
      selected: index === position,
      ...(state.marked.includes(draft.id) && { marked: true as const }),
      ...(isDeleted(state, draft) && { deleted: true as const }),
      hits,
      ...(line && { line }),
    };
  });
  const chosen = shown[position];
  return {
    scope: state.scope,
    query: state.query,
    cursor: state.cursor,
    empty: rows.length === 0 ? (list.drafts.length === 0 ? "nothing stashed" : "no match") : undefined,
    scopes: list.scopes,
    total: list.drafts.length,
    scoped: list.drafts.map((draft) => ({
      text: draft.text,
      age: relativeAgeOf(draft.stashedAt, now),
      ...projectContextOf(draft.origin, home),
    })),
    help: state.help,
    rows: shown,
    ...(state.preview &&
      chosen && {
        preview: {
          text: chosen.text,
          hits: chosen.hits,
          age: chosen.age,
          place: chosen.place,
          ...(chosen.branch && { branch: chosen.branch }),
          path: pathOf(rows[position].draft, home),
          time: exactTimeOf(rows[position].draft.stashedAt, now),
          scroll: scrollOf(state, rows[position].draft),
          raw: state.raw,
        },
      }),
  };
}

function scrollOf(state: PickerState, draft: Draft): number {
  return state.previewScroll?.id === draft.id ? state.previewScroll.by : 0;
}

function pathOf(draft: Draft, home: string | undefined): string {
  return draft.origin.path === undefined ? "" : homePathLabelOf(draft.origin.path, home);
}

export function positionOf(state: PickerState, rows: readonly unknown[]): number {
  return Math.min(state.index, rows.length - 1);
}

function lineOf(state: PickerState): Line {
  return { text: state.query, cursor: state.cursor };
}

function withLine(state: PickerState, line: Line): PickerState {
  return { ...state, query: line.text, cursor: line.cursor, index: line.text === state.query ? state.index : 0 };
}
