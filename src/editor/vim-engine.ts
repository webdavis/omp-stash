import type { EditorKey, EditorMode } from "./draft-editor.ts";

export type VimBuffer = { text: string; cursor: number };
export type VimMode = Exclude<EditorMode, "plain">;

export interface VimEngine {
  mode(): VimMode;
  pending(): string;
  selection(): { from: number; to: number } | undefined;
  handle(key: EditorKey): boolean;
  typed(before: VimBuffer): void;
}

export type VimEngines = (buffer: VimBuffer) => VimEngine;
