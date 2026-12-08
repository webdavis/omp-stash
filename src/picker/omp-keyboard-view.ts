import type { ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import type { KeyEvent, PasteEvent } from "@oh-my-pi/pi-tui";
import { jsx } from "@oh-my-pi/pi-tui/jsx-runtime";
import { pickerKeyOf, pickerKeyOfPaste } from "./omp-keys.ts";
import type { PickerKey } from "./picker.ts";

const KEPT_FROM_OMP = true;

export function ompKeyboardView(press: (key: PickerKey) => void): ExtensionRender {
  return jsx("col", {
    onKey: (event: KeyEvent) => {
      const key = pickerKeyOf(event);
      if (key) press(key);
      return KEPT_FROM_OMP;
    },
    onPaste: (paste: PasteEvent) => {
      press(pickerKeyOfPaste(paste.text));
      return KEPT_FROM_OMP;
    },
  });
}
