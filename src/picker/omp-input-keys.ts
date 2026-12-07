import { decodeInput } from "@oh-my-pi/pi-tui/driver/input/decoder";
import type { PickerKey } from "./picker.ts";

const KEY_RELEASE = "release";
const PASTE = "paste";
const LINE_BREAK = /\s*[\r\n]+\s*/g;

export function ompInputKeys(data: string): PickerKey[] {
  return decodeInput(data).flatMap((event) => {
    if (event.type === "paste") return [{ id: PASTE, printable: event.paste.text.replace(LINE_BREAK, " ") }];
    if (event.type !== "key" || event.key.kind === KEY_RELEASE) return [];
    return [{ id: event.key.id, printable: event.key.text }];
  });
}
