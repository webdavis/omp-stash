const MODIFIER_ORDER = ["ctrl", "alt", "shift", "super"];
const KEY_ALIASES: Record<string, string> = {
  esc: "escape",
  return: "enter",
  pageup: "pageUp",
  pagedown: "pageDown",
};
const CHORD = /^((?:[a-z]+\+)*)(.+)$/;

export function shortcutChord(name: string): string {
  const [, prefix = "", key = ""] = CHORD.exec(name) ?? [];
  const modifiers = prefix.split("+");
  return [...MODIFIER_ORDER.filter((modifier) => modifiers.includes(modifier)), KEY_ALIASES[key] ?? key].join("+");
}
