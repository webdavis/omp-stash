const MODIFIER_ORDER = ["ctrl", "alt", "shift", "super"];
const CHORD = /^((?:[a-z]+\+)*)(.+)$/;

export function shortcutChord(name: string): string {
  const [, prefix = "", key = ""] = CHORD.exec(name) ?? [];
  const modifiers = prefix.split("+");
  return [...MODIFIER_ORDER.filter((modifier) => modifiers.includes(modifier)), key].join("+");
}
