export type Register = { readonly text: string; readonly linewise: boolean };
export type Registers = { readonly unnamed?: Register; readonly named: Readonly<Record<string, Register>> };
export type Store = {
  readonly text: string;
  readonly linewise: boolean;
  readonly yank: boolean;
  readonly name?: string;
};

export const NO_REGISTERS: Registers = { named: {} };

const LETTER = /^[a-zA-Z]$/;
const NUMBERED_OR_SMALL = /^[0-9-]$/;
const CLIPBOARD = /^[+*]$/;
const READABLE = /^[a-zA-Z0-9-]$/;

export function stored(registers: Registers, { text, linewise, yank, name }: Store): Registers {
  if (name === "_") return registers;
  if (name !== undefined && LETTER.test(name)) {
    const key = name.toLowerCase();
    const previous = registers.named[key];
    const join = previous && (previous.linewise || linewise) ? "\n" : "";
    const entry =
      name !== key && previous ? { text: previous.text + join + text, linewise: join !== "" } : { text, linewise };
    return { unnamed: entry, named: { ...registers.named, [key]: entry } };
  }
  const entry = { text, linewise };
  // shortcut: "+ and "* are the unnamed register until the picker has a clipboard port.
  if (name !== undefined && CLIPBOARD.test(name)) return { ...registers, unnamed: entry };
  if (name !== undefined && NUMBERED_OR_SMALL.test(name))
    return { unnamed: entry, named: { ...registers.named, [name]: entry } };
  if (yank) return { unnamed: entry, named: { ...registers.named, "0": entry } };
  if (linewise || text.includes("\n")) return { unnamed: entry, named: { ...shifted(registers.named), "1": entry } };
  return { unnamed: entry, named: { ...registers.named, "-": entry } };
}

export function registerNamed(registers: Registers, name: string | undefined): Register | undefined {
  if (name === undefined || name === '"' || CLIPBOARD.test(name)) return registers.unnamed;
  return READABLE.test(name) ? registers.named[name.toLowerCase()] : undefined;
}

function shifted(named: Readonly<Record<string, Register>>): Record<string, Register> {
  const next = { ...named };
  for (let n = 9; n > 1; n--) {
    const previous = named[String(n - 1)];
    if (previous) next[String(n)] = previous;
  }
  return next;
}
