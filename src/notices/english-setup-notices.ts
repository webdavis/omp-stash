import type { Notifier } from "./notifier.ts";
import type { OnceGuard } from "./once-guard.ts";
import type { KeyUse, SetupNotices } from "../settings/setup-notices.ts";

const LOST_USE: Record<KeyUse, string> = {
  stash: "stash",
  pick: "open the picker",
  "stash a copy": "stash a copy",
  swap: "swap the prompt with a draft",
};

export class EnglishSetupNotices implements SetupNotices {
  constructor(
    private readonly notifier: Notifier,
    private readonly guard: OnceGuard,
  ) {}

  databaseNewer(): void {
    this.guard.once("databaseNewer", () =>
      this.notifier.warning("the database is from a newer version, so it is read only"),
    );
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.guard.once(`settingRejected ${name}`, () =>
      this.notifier.warning(`${name} ${JSON.stringify(value)} is not allowed, using ${String(using)}`),
    );
  }

  settingsUnreadable(): void {
    this.guard.once("settingsUnreadable", () =>
      this.notifier.warning("couldn't read the settings, using the defaults"),
    );
  }

  keyTaken(key: string, holder: string, use: KeyUse): void {
    this.guard.once(`keyTaken ${key}`, () =>
      this.notifier.warning(`${key} is already used by ${holder}, so it will not ${LOST_USE[use]}`),
    );
  }
}
