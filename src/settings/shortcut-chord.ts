const MODIFIER_ORDER = ["ctrl", "alt", "shift", "super"];
const KEY_ALIASES: Record<string, string> = {
  esc: "escape",
  return: "enter",
  pageup: "pageUp",
  pagedown: "pageDown",
};
const CHORD = /^((?:[a-z]+\+)*)(.+)$/;
const SHIFTED_SYMBOLS = new Set("!@#$%^&*()_+{}|:<>?~");

export function shortcutChord(name: string): string {
  const [, prefix = "", key = ""] = CHORD.exec(name) ?? [];
  const modifiers = prefix.split("+");
  const held = MODIFIER_ORDER.filter((modifier) => modifiers.includes(modifier));
  if (held.join() === "shift" && SHIFTED_SYMBOLS.has(key)) return key;
  return [...held, KEY_ALIASES[key] ?? key].join("+");
}
