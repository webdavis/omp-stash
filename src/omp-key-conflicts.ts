import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export class OmpKeyConflicts {
  constructor(private readonly omp: Pick<ExtensionAPI, "getShortcutConflict">) {}
}
