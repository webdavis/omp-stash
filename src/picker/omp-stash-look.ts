import { definePickerLook, pickerTerm } from "@oh-my-pi/pi-tui/term/painters/picker";
import { paintedRow } from "./omp-span-paint.ts";
import type { Palette } from "../theme/palette.ts";
import type { PickerFrame } from "./picker-frame.ts";

type StashTerm = { stash?: PickerFrame; palette?: Palette };

definePickerLook("omp-stash", (node, cx) => {
  const { stash, palette } = pickerTerm(node) as StashTerm;
  if (!stash || !palette) return { rows: [] };
  return { rows: stash.rows.map((row) => paintedRow(row, palette, cx.theme)) };
});
