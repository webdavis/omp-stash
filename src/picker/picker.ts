import type { LineEdit } from "./line-edit.ts";
import type { Scope } from "../draft/scope.ts";

export type PickerKey = { id: string; printable?: string };
export type PickerHint = { key: string; does: string };
export type PickerCommand =
  | { do: "move"; by: -1 | 1 }
  | { do: "cycle-scope" }
  | { do: "insert" | "prepend" | "append" | "delete" | "undo" | "close" | "ignore" }
  | { do: "edit"; edit: LineEdit }
  | { do: "type"; text: string };
export type PickerSnapshot = {
  scope: Scope;
  query: string;
  cursor: number;
  rows: { text: string; age: string; place: string; branch?: string; selected: boolean; deleted?: true }[];
  empty?: "nothing stashed" | "no match";
};
