import type { EditorView } from "../editor/draft-editor.ts";
import type { LineEdit } from "../editor/line-edit.ts";
import type { Scope } from "../draft/scope.ts";

export type PickerKey = { id: string; printable?: string; pasted?: string };
export type PickerHint = { key: string; does: string; compact?: true };
export type PickerCommand =
  | { do: "move"; by: -1 | 1 }
  | { do: "scroll-preview"; by: -1 | 1 }
  | { do: "cycle-scope" }
  | {
      do:
        | "insert"
        | "insert-keep"
        | "mark"
        | "copy"
        | "prepend"
        | "append"
        | "delete"
        | "undo"
        | "close"
        | "help"
        | "preview"
        | "raw"
        | "edit-draft"
        | "external"
        | "ignore";
    }
  | { do: "edit"; edit: LineEdit }
  | { do: "type"; text: string };
export type PickerEditCommand = "save" | "cancel" | "external";
export type MatchingLine = { number: number; text: string; hits: number[] };
export type ScopedDraft = { text: string; age: string; place: string; branch?: string };
export type PickerRow = ScopedDraft & {
  selected: boolean;
  marked?: true;
  deleted?: true;
  hits: number[];
  line?: MatchingLine;
};
export type PickerPreview = {
  text: string;
  hits: number[];
  age: string;
  place: string;
  branch?: string;
  path: string;
  time: string;
  scroll: number;
  raw: boolean;
};
export type PickerEditing = EditorView & { discard: boolean };
export type PickerSnapshot = {
  scope: Scope;
  scopes: { scope: Scope; count: number }[];
  query: string;
  cursor: number;
  rows: PickerRow[];
  total: number;
  scoped: ScopedDraft[];
  help: boolean;
  empty?: "nothing stashed" | "no match";
  preview?: PickerPreview;
  editing?: PickerEditing;
};
