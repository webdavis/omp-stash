import type { OnceGuard } from "./once-guard.ts";
import type { KeyUse, SetupNotices } from "./setup-notices.ts";

export class WarnOnceSetupNotices implements SetupNotices {
  constructor(
    private readonly notices: SetupNotices,
    private readonly guard: OnceGuard,
  ) {}

  settingsUnreadable(): void {
    this.once("settingsUnreadable", () => this.notices.settingsUnreadable());
  }

  databaseNewer(): void {
    this.once("databaseNewer", () => this.notices.databaseNewer());
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.once(`settingRejected ${name}`, () => this.notices.settingRejected(name, value, using));
  }

  keyTaken(key: string, holder: string, use: KeyUse): void {
    this.once(`keyTaken ${key}`, () => this.notices.keyTaken(key, holder, use));
  }

  private once(key: string, tell: () => void): void {
    if (this.guard.firstTime(key)) tell();
  }
}
