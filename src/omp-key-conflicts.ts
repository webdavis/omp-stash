import type { ExtensionAPI, KeyId } from "@oh-my-pi/pi-coding-agent";
import type { KeyConflicts } from "./key-conflicts.ts";

export class OmpKeyConflicts implements KeyConflicts {
  constructor(private readonly omp: Pick<ExtensionAPI, "getShortcutConflict">) {}

  holderOf(key: string): string | undefined {
    this.omp.getShortcutConflict(key as KeyId);
    return undefined;
  }
}
