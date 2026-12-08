import type { KeyEvent } from "@oh-my-pi/pi-tui";
import type { PickerKey } from "./picker.ts";

export function pickerKeyOf(key: Pick<KeyEvent, "id" | "text" | "kind">): PickerKey {
  return { id: key.id, printable: key.text };
}
