import type { EditorScroll } from "../editor/draft-editor.ts";

export interface TextWindow {
  topFor(row: number, total: number, room: number, scroll?: EditorScroll): number;
}
