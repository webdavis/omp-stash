import type { KeyEvent } from "@oh-my-pi/pi-tui";
import type { PickerKey } from "./picker.ts";

const KEY_RELEASE = "release";
const PASTE = "paste";
const LINE_BREAK = /\s*[\r\n]+\s*/g;
const CARRIAGE_RETURN = /\r\n?/g;

export function pickerKeyOf(key: Pick<KeyEvent, "id" | "text" | "kind">): PickerKey | undefined {
  return key.kind === KEY_RELEASE ? undefined : { id: key.id, printable: key.text };
}

export function pickerKeyOfPaste(text: string): PickerKey {
  return { id: PASTE, printable: text.replace(LINE_BREAK, " "), pasted: text.replace(CARRIAGE_RETURN, "\n") };
}
