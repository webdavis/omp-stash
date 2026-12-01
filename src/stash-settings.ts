import type { Scope } from "./scope.ts";

export const PLACEMENTS = ["above", "below"] as const;
export const VIEWS = ["list", "summary", "preview"] as const;
export const LIST_SIZES = [1, 2, 3] as const;

export type Placement = (typeof PLACEMENTS)[number];
export type View = (typeof VIEWS)[number];
export type StashSettings = {
  placement: Placement;
  view: View;
  listSize: (typeof LIST_SIZES)[number];
  stashKey: string;
  pickKey: string;
  autoRestore: boolean;
  scope: Scope;
};

export const DEFAULT_SETTINGS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "alt+s",
  pickKey: "alt+shift+s",
  autoRestore: false,
  scope: "path",
};
