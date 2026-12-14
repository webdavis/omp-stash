import { definePickerLook, pickerTerm } from "@oh-my-pi/pi-tui/term/painters/picker";
import { paintedRow } from "./omp-span-paint.ts";
import type { Palette } from "../theme/palette.ts";
import type { PickerFrame } from "./picker-frame.ts";

type StashTerm = { stash?: PickerFrame; palette?: Palette };

definePickerLook("omp-stash", (node, cx) => {
  const { stash, palette } = pickerTerm(node) as StashTerm;
  if (!stash || !palette) return { rows: [] };
  const pointer = node.children()[0];
  return {
    rows: stash.rows.map((row) => paintedRow(row, palette, cx.theme)),
    ...(pointer && { hits: [{ row: 0, col: 0, width: stash.width, height: stash.rows.length, node: pointer }] }),
  };
});
