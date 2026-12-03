const MODIFIERS = ["ctrl", "alt", "shift", "super"];
const NAMED = [
  "escape",
  "esc",
  "enter",
  "return",
  "tab",
  "space",
  "backspace",
  "delete",
  "insert",
  "clear",
  "home",
  "end",
  "pageUp",
  "pageup",
  "pageDown",
  "pagedown",
  "up",
  "down",
  "left",
  "right",
];
const FUNCTION_KEYS = Array.from({ length: 35 }, (_, index) => `f${index + 1}`);
const NAMED_KEYS = new Set([...NAMED, ...FUNCTION_KEYS]);
const PRINTABLE_CHARACTER = /^[^\p{Cc}\p{White_Space}]$/u;
const CHORD = /^((?:[a-z]+\+)*)(.+)$/;

export function isShortcutName(text: string): boolean {
  const chord = CHORD.exec(text);
  if (chord === null) return false;
  const [, prefix = "", base = ""] = chord;
  const modifiers = prefix.split("+").slice(0, -1);
  return (
    modifiers.every((modifier) => MODIFIERS.includes(modifier)) &&
    new Set(modifiers).size === modifiers.length &&
    (NAMED_KEYS.has(base) || (PRINTABLE_CHARACTER.test(base) && base === base.toLowerCase()))
  );
}
