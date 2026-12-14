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
const NUMBERED_SMALL_OR_CLIPBOARD = /^[0-9+*-]$/;
const READABLE = /^[a-zA-Z0-9+*-]$/;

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
  if (name !== undefined && NUMBERED_SMALL_OR_CLIPBOARD.test(name))
    return { unnamed: entry, named: { ...registers.named, [name]: entry } };
  if (yank) return { unnamed: entry, named: { ...registers.named, "0": entry } };
  if (linewise || text.includes("\n")) return { unnamed: entry, named: { ...shifted(registers.named), "1": entry } };
  return { unnamed: entry, named: { ...registers.named, "-": entry } };
}

export function clipboardLoaded(registers: Registers, name: string, text: string): Registers {
  const linewise = text.endsWith("\n");
  const entry = { text: linewise ? text.slice(0, -1) : text, linewise };
  return { ...registers, named: { ...registers.named, [name]: entry } };
}

export function registerNamed(registers: Registers, name: string | undefined): Register | undefined {
  if (name === undefined || name === '"') return registers.unnamed;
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
