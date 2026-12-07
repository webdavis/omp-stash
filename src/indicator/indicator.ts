import type { Draft } from "../draft/draft.ts";

export type IndicatorRow = { kind: "header" | "draft" | "summary" | "preview" | "blank"; lead?: string; text: string };
export type IndicatorSnapshot = {
  drafts: Draft[];
  count: number;
  autoRestore: boolean;
  stashKey: string;
  pickKey: string;
};
