import type { ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import { signal } from "@oh-my-pi/pi-tui";
import { jsx } from "@oh-my-pi/pi-tui/jsx-runtime";
import type { PickerCanvas } from "./omp-picker-view.ts";

type PickedKey = Parameters<PickerCanvas["onKey"]>[0];

export function reactiveCanvas(props: PickerCanvas): ExtensionRender {
  const keysHandled = signal(0);
  return jsx("canvas", {
    paint: (width: number) => {
      keysHandled();
      return props.paint(width);
    },
    onKey: (key: PickedKey) => {
      const consumed = props.onKey(key);
      keysHandled.update((count) => count + 1);
      return consumed;
    },
  });
}
