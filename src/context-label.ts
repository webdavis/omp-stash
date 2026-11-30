import type { Origin } from "./draft.ts";

export interface ContextLabel {
  of(origin: Origin): string;
}
