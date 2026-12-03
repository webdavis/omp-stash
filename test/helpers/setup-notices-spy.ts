import type { KeyUse, SetupNotices } from "../../src/settings/setup-notices.ts";

export class SetupNoticesSpy implements SetupNotices {
  readonly messages: string[] = [];

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.messages.push(`settingRejected ${name} ${JSON.stringify(value)} ${JSON.stringify(using)}`);
  }

  settingsUnreadable(): void {
    this.messages.push("settingsUnreadable");
  }

  databaseNewer(): void {
    this.messages.push("databaseNewer");
  }

  keyTaken(key: string, holder: string, use: KeyUse): void {
    this.messages.push(`keyTaken ${key} ${holder} ${use}`);
  }
}
