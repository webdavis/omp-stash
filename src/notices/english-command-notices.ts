import type { CommandNotices } from "../command/command-notices.ts";
import type { Notifier } from "./notifier.ts";
import type { Scope } from "../draft/scope.ts";

export class EnglishCommandNotices implements CommandNotices {
  constructor(private readonly notifier: Notifier) {}

  autoRestore(on: boolean): void {
    this.notifier.info(on ? "✓ auto-restore on" : "auto-restore off");
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    const autoRestore = summary.autoRestore ? "auto-restore on" : "auto-restore off";
    this.notifier.info(`${summary.count} stashed (${summary.scope}), ${autoRestore}, database ${summary.databasePath}`);
  }

  usage(): void {
    this.notifier.info("usage: /stash [auto]");
  }
}
