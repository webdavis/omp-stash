import type { LineEdit } from "../editor/line-edit.ts";
import type { Scope } from "../draft/scope.ts";

export type PickerKey = { id: string; printable?: string; pasted?: string };
export type PickerHint = { key: string; does: string; compact?: true };
export type PickerCommand =
  | { do: "move"; by: -1 | 1 }
  | { do: "scroll-preview"; by: -1 | 1 }
  | { do: "cycle-scope" }
  | { do: "insert" | "prepend" | "append" | "delete" | "undo" | "close" | "help" | "preview" | "raw" | "ignore" }
  | { do: "edit"; edit: LineEdit }
  | { do: "type"; text: string };
export type MatchingLine = { number: number; text: string; hits: number[] };
export type PickerRow = {
  text: string;
  age: string;
  place: string;
  branch?: string;
  selected: boolean;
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
export type PickerSnapshot = {
  scope: Scope;
  scopes: { scope: Scope; count: number }[];
  query: string;
  cursor: number;
  rows: PickerRow[];
  total: number;
  help: boolean;
  empty?: "nothing stashed" | "no match";
  preview?: PickerPreview;
};
