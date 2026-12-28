import type { ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import { computed, signal } from "@oh-my-pi/pi-tui";
import { jsx } from "@oh-my-pi/pi-tui/jsx-runtime";
import type { MountedSheet } from "./omp-prompt-picker.ts";
import "./omp-stash-look.ts";
import type { PickerSheet } from "./picker-sheet.ts";

export function ompPickerNode(look: () => PickerSheet): MountedSheet<ExtensionRender> {
  const redraws = signal(0);
  const sheet = computed(() => {
    redraws();
    return look();
  });
  return {
    render: jsx("picker", {
      layout: "rows",
      preview: "none",
      modal: false,
      anchor: "composer",
      title: () => sheet().title,
      query: () => sheet().query,
      cursor: () => sheet().cursor,
      placeholder: () => sheet().placeholder,
      items: () => sheet().items,
      selected: () => sheet().selected,
      empty: () => sheet().empty,
      term: () => sheet().term,
    }),
    redraw: () => redraws.update((count) => count + 1),
  };
}
