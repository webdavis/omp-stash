import type { Origin } from "./draft.ts";

export interface Origins {
  now(): Promise<Origin>;
}
