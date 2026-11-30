import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { CommandNotices } from "./command-notices.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";
import type { Scope } from "./scope.ts";

type NotifierContext = { ui: Pick<ExtensionUIContext, "notify"> };

const STASH_FAILURE_TEXT: Record<StoreFailure, string> = {
  locked: "the database is locked",
  "read-only": "the database is read only",
  rejected: "the database rejected the draft",
  unavailable: "the database is unavailable",
};

export class OmpNotifier implements StashNotices, SetupNotices, CommandNotices {
  constructor(private readonly context: () => NotifierContext) {}

  nothingStashed(): void {
    this.context().ui.notify("omp-stash: nothing stashed", "info");
  }

  refused(reason: "chip" | "too long"): void {
    const text =
      reason === "chip"
        ? "the prompt holds a pasted chip. ctrl+shift+v pastes plain text"
        : "the prompt is over 1,000,000 characters";
    this.context().ui.notify(`omp-stash: couldn't stash: ${text}`, "warning");
  }

  failed(reason: StoreFailure): void {
    this.context().ui.notify(`omp-stash: couldn't stash: ${STASH_FAILURE_TEXT[reason]}`, "warning");
  }

  notRemoved(reason: StoreFailure): void {
    this.context().ui.notify(
      `omp-stash: restored, but couldn't remove the draft: the database is ${reason.replace("-", " ")}`,
      "warning",
    );
  }

  databaseNewer(): void {
    this.context().ui.notify("omp-stash: the database is from a newer version, so it is read only", "warning");
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.context().ui.notify(
      `omp-stash: ${name} ${JSON.stringify(value)} is not allowed, using ${String(using)}`,
      "warning",
    );
  }

  settingsUnreadable(): void {
    this.context().ui.notify("omp-stash: couldn't read the settings, using the defaults", "warning");
  }

  keyTaken(key: string, holder: string): void {
    this.context().ui.notify(`omp-stash: ${key} is already used by ${holder}, so it will not stash`, "warning");
  }

  autoRestore(on: boolean): void {
    this.context().ui.notify(on ? "omp-stash: ✓ auto-restore on" : "omp-stash: auto-restore off", "info");
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    const autoRestore = summary.autoRestore ? "auto-restore on" : "auto-restore off";
    this.context().ui.notify(
      `omp-stash: ${summary.count} stashed (${summary.scope}), ${autoRestore}, database ${summary.databasePath}`,
      "info",
    );
  }

  usage(): void {
    this.context().ui.notify("omp-stash: usage: /stash [auto]", "info");
  }
}
