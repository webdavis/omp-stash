import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { SetupNotices } from "./setup-notices.ts";

type NoticeContext = { ui: Pick<ExtensionUIContext, "notify"> };

export class OmpSetupNotices implements SetupNotices {
  constructor(private readonly context: () => NoticeContext) {}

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
}
