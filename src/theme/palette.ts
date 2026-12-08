export type Slot =
  | "fill"
  | "line"
  | "accent"
  | "key"
  | "muted"
  | "label"
  | "value"
  | "text"
  | "strong"
  | "faint"
  | "selected"
  | "chip"
  | "bar"
  | "count"
  | "match"
  | "tabOn"
  | "tabOnText"
  | "tabOff"
  | "tabOffText"
  | "undoKey"
  | "caret";
export type Palette = Record<Slot, string>;

export const PLUM: Palette = {
  fill: "#161a21",
  line: "#3a414c",
  accent: "#00b4ff",
  key: "#ffb347",
  muted: "#9ca3b0",
  label: "#8d94a3",
  value: "#c9ced8",
  text: "#e5e5e7",
  strong: "#ffffff",
  faint: "#4a525e",
  selected: "#1f2630",
  chip: "#232934",
  bar: "#c792ea",
  count: "#d9b48a",
  match: "#f38ba8",
  tabOn: "#5b3f8c",
  tabOnText: "#f1eaff",
  tabOff: "#242933",
  tabOffText: "#a3a9b5",
  undoKey: "#8f7a55",
  caret: "#e5e5e7",
};

export const OMP: Palette = {
  fill: "",
  line: "border",
  accent: "accent",
  key: "warning",
  muted: "muted",
  label: "dim",
  value: "text",
  text: "text",
  strong: "text",
  faint: "dim",
  selected: "selectedBg",
  chip: "selectedBg",
  bar: "accent",
  count: "warning",
  match: "error",
  tabOn: "selectedBg",
  tabOnText: "accent",
  tabOff: "",
  tabOffText: "muted",
  undoKey: "dim",
  caret: "inverse",
};
