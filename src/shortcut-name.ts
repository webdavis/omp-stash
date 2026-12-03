const MODIFIERS = ["ctrl", "alt", "shift", "super"];
const CHARACTERS = "abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./!@#$%^&*()_+|~{}:<>?";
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
  "pageDown",
  "up",
  "down",
  "left",
  "right",
];
const FUNCTION = /^f([1-9]|[12]\d|3[0-5])$/;
const BASE_KEYS = new Set([...CHARACTERS, ...NAMED]);
const CHORD = /^((?:[a-z]+\+)*)(.+)$/;

export function isShortcutName(text: string): boolean {
  const chord = CHORD.exec(text);
  if (chord === null) return false;
  const [, prefix = "", base = ""] = chord;
  const modifiers = prefix.split("+").slice(0, -1);
  return (
    modifiers.every((modifier) => MODIFIERS.includes(modifier)) &&
    new Set(modifiers).size === modifiers.length &&
    (BASE_KEYS.has(base) || FUNCTION.test(base))
  );
}
