import type { Origin } from "../draft/draft.ts";

export interface Origins {
  now(): Promise<Origin>;
}
