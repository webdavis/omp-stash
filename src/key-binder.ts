import type { KeyAction } from "./key-action.ts";

export interface KeyBinder {
  bind(key: string, action: KeyAction): void;
}
