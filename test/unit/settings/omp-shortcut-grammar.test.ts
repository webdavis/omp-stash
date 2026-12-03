import { expect, test } from "bun:test";
import { canonicalKeyId } from "@oh-my-pi/pi-coding-agent/config/keybindings/key-id";
import { decodeKey } from "@oh-my-pi/pi-tui/driver/input/keys";
import { isShortcutName } from "../../../src/settings/shortcut-name.ts";

const NAMES = [
  "alt+s",
  "alt+shift+s",
  "shift+alt+z",
  "alt+return",
  "ctrl+esc",
  "super+shift+alt+ctrl+f12",
  "ctrl++",
  "ctrl+pageUp",
  "?",
  "a",
  "alt+f13",
  "f35",
  '"',
  "é",
  "ctrl+é",
];

function range(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

const MODIFIERS = range(1, 16);
const CHARACTERS = [...range(0, 0x7f).map((code) => String.fromCharCode(code)), ..."éßжä中😀É"];
const CODEPOINTS = [...CHARACTERS.map((character) => character.codePointAt(0)!), ...range(57376, 57427)];
const SEQUENCES = [
  ...CHARACTERS.flatMap((character) => [character, `\x1b${character}`]),
  ..."ABCDEFHMPQRSabcdejkmnoXpqrstuvwxy".split("").map((final) => `\x1bO${final}`),
  ...CODEPOINTS.flatMap((codepoint) => MODIFIERS.map((modifiers) => `\x1b[${codepoint};${modifiers}u`)),
  ...range(1, 34).flatMap((number) => MODIFIERS.map((modifiers) => `\x1b[${number};${modifiers}~`)),
  ..."ABCDEFHPQRSZ".split("").flatMap((final) => MODIFIERS.map((modifiers) => `\x1b[1;${modifiers}${final}`)),
];
const CONTEXTS = [
  { kitty: false, backspaceIsCtrl: false },
  { kitty: true, backspaceIsCtrl: true },
];
const EMITTED = new Set(
  CONTEXTS.flatMap((context) => SEQUENCES.map((sequence) => decodeKey(sequence, context)?.id)).filter(
    (id) => id !== undefined,
  ),
);

test("every key omp's decoder emits and an extension shortcut can match is a shortcut name, also in lower case", () => {
  const matchable = [...EMITTED].filter((id) => canonicalKeyId(id.toLowerCase()) === id);

  const rejected = matchable.flatMap((id) => [id, id.toLowerCase()]).filter((name) => !isShortcutName(name));

  expect(rejected).toEqual([]);
});

test("every shortcut name matches a key omp's decoder emits", () => {
  const verdicts = NAMES.map((name) => ({
    name,
    accepted: isShortcutName(name),
    emitted: EMITTED.has(canonicalKeyId(name.toLowerCase())),
  }));

  expect(verdicts).toEqual(NAMES.map((name) => ({ name, accepted: true, emitted: true })));
});
