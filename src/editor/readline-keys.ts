import type { LineEdit } from "./line-edit.ts";

const EDITS: [keys: string, edit: LineEdit][] = [
  ["backspace", { to: "left", cut: true }],
  ["left ctrl+b", { to: "left" }],
  ["right ctrl+f", { to: "right" }],
  ["alt+left ctrl+left alt+b", { to: "word-left" }],
  ["alt+right ctrl+right alt+f", { to: "word-right" }],
  ["home ctrl+a", { to: "start" }],
  ["end ctrl+e", { to: "end" }],
  ["delete ctrl+d", { to: "right", cut: true }],
  ["ctrl+w alt+backspace ctrl+backspace", { to: "word-left", cut: true }],
  ["alt+d alt+delete ctrl+delete", { to: "word-right", cut: true }],
  ["ctrl+u", { to: "start", cut: true }],
  ["ctrl+k", { to: "end", cut: true }],
];
const EDIT_OF_KEY = new Map(EDITS.flatMap(([keys, edit]) => keys.split(" ").map((key) => [key, edit] as const)));

export function readlineEditFor(key: string): LineEdit | undefined {
  return EDIT_OF_KEY.get(key);
}
