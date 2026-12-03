import type { Notifier } from "./notifier.ts";
import type { KeyUse, SetupNotices } from "./setup-notices.ts";

const LOST_USE: Record<KeyUse, string> = { stash: "stash", pick: "open the picker" };

export class EnglishSetupNotices implements SetupNotices {
  private readonly shown = new Set<string>();

  constructor(private readonly notifier: Notifier) {}

  databaseNewer(): void {
    this.warnOnce("databaseNewer", "the database is from a newer version, so it is read only");
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.warnOnce(`settingRejected ${name}`, `${name} ${JSON.stringify(value)} is not allowed, using ${String(using)}`);
  }

  settingsUnreadable(): void {
    this.warnOnce("settingsUnreadable", "couldn't read the settings, using the defaults");
  }

  keyTaken(key: string, holder: string, use: KeyUse): void {
    this.warnOnce(`keyTaken ${key}`, `${key} is already used by ${holder}, so it will not ${LOST_USE[use]}`);
  }

  private warnOnce(key: string, message: string): void {
    if (this.shown.has(key)) return;
    this.shown.add(key);
    this.notifier.warning(message);
  }
}
