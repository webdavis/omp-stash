import type { Scope } from "./scope.ts";

export type Placement = "above" | "below";
export type View = "list" | "summary" | "preview";
export type StashSettings = {
  placement: Placement;
  view: View;
  listSize: 1 | 2 | 3;
  stashKey: string;
  pickKey: string;
  autoRestore: boolean;
  scope: Scope;
};
