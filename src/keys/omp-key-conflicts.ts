import type { ExtensionAPI, KeyId, ShortcutConflict } from "@oh-my-pi/pi-coding-agent";
import type { KeyConflicts } from "./key-conflicts.ts";

const OMP = "omp";

export class OmpKeyConflicts implements KeyConflicts {
  constructor(private readonly omp: Pick<ExtensionAPI, "getShortcutConflict">) {}

  holderOf(key: string): string | undefined {
    const conflict = this.conflictOf(key);
    if (conflict?.kind === "keybinding") return `${OMP} ${conflict.keybindings.join(", ")}`;
    if (conflict?.kind === "extension") return conflict.extensionPath;
    return conflict && OMP;
  }

  private conflictOf(key: string): ShortcutConflict | undefined {
    try {
      return this.omp.getShortcutConflict(key as KeyId);
    } catch {
      return undefined;
    }
  }
}
