import type { KeyEvent } from "@oh-my-pi/pi-tui";
import type { PickerKey } from "./picker.ts";

const KEY_RELEASE = "release";

export function pickerKeyOf(key: Pick<KeyEvent, "id" | "text" | "kind">): PickerKey | undefined {
  return key.kind === KEY_RELEASE ? undefined : { id: key.id, printable: key.text };
}
