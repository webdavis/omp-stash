import type { ExtensionAPI, KeyId } from "@oh-my-pi/pi-coding-agent";
import type { KeyConflicts } from "./key-conflicts.ts";

const OMP = "omp";

export class OmpKeyConflicts implements KeyConflicts {
  constructor(private readonly omp: Pick<ExtensionAPI, "getShortcutConflict">) {}

  holderOf(key: string): string | undefined {
    const conflict = this.omp.getShortcutConflict(key as KeyId);
    if (conflict?.kind === "keybinding") return `${OMP} ${conflict.keybindings.join(", ")}`;
    if (conflict?.kind === "extension") return conflict.extensionPath;
    return conflict && OMP;
  }
}
