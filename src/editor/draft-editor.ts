export type EditorKey = { id: string; printable?: string; pasted?: string };
export type EditorMode = "plain" | "insert" | "normal" | "visual" | "visual-line" | "replace";
export type EditorScroll = { seq: number; to: "center" | "top" | "bottom" } | { seq: number; by: number };
export type EditorView = {
  text: string;
  cursor: number;
  mode: EditorMode;
  pending: string;
  selection?: { from: number; to: number };
  search?: { forward: boolean; query: string; missed: boolean };
  scroll?: EditorScroll;
};

export interface DraftEditor {
  view(): EditorView;
  press(key: EditorKey): void;
  replace(text: string): void;
}

export interface DraftEditors {
  open(text: string): DraftEditor;
}
