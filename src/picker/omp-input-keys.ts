import { decodeInput } from "@oh-my-pi/pi-tui/driver/input/decoder";
import type { PickerKey } from "./picker.ts";

export function ompInputKeys(data: string): PickerKey[] {
  return decodeInput(data).flatMap((event) => {
    if (event.type !== "key") return [];
    return [{ id: event.key.id, printable: event.key.text }];
  });
}
