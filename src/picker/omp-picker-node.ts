import type { ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import { computed } from "@oh-my-pi/pi-tui";
import { jsx } from "@oh-my-pi/pi-tui/jsx-runtime";
import type { PickerSheet } from "./picker-sheet.ts";

export function ompPickerNode(look: () => PickerSheet): ExtensionRender {
  const sheet = computed(look);
  return jsx("picker", {
    layout: "rows",
    preview: "none",
    title: () => sheet().title,
    items: () => sheet().items,
    selected: () => sheet().selected,
    empty: () => sheet().empty,
    term: () => sheet().term,
  });
}
