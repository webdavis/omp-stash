import type { Notifier } from "./notifier.ts";
import type { KeyUse, SetupNotices } from "./setup-notices.ts";

const LOST_USE: Record<KeyUse, string> = { stash: "stash", pick: "open the picker" };

export class EnglishSetupNotices implements SetupNotices {
  constructor(private readonly notifier: Notifier) {}

  databaseNewer(): void {
    this.notifier.warning("the database is from a newer version, so it is read only");
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.notifier.warning(`${name} ${JSON.stringify(value)} is not allowed, using ${String(using)}`);
  }

  settingsUnreadable(): void {
    this.notifier.warning("couldn't read the settings, using the defaults");
  }

  keyTaken(key: string, holder: string, use: KeyUse): void {
    this.notifier.warning(`${key} is already used by ${holder}, so it will not ${LOST_USE[use]}`);
  }
}
