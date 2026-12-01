import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { CommandNotices } from "./command-notices.ts";
import type { Scope } from "./scope.ts";

type NoticeContext = { ui: Pick<ExtensionUIContext, "notify"> };

export class OmpCommandNotices implements CommandNotices {
  constructor(private readonly context: () => NoticeContext) {}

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
