import type { CommandNotices } from "./command-notices.ts";
import type { Scope } from "./scope.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";

export class WarnOnceNotifier implements StashNotices, SetupNotices, CommandNotices {
  private readonly told = new Set<string>();

  constructor(private readonly notices: StashNotices & SetupNotices & CommandNotices) {}

  nothingStashed(): void {
    this.notices.nothingStashed();
  }

  refused(reason: "chip" | "too long"): void {
    this.notices.refused(reason);
  }

  failed(reason: StoreFailure): void {
    this.once(`failed ${reason}`, () => this.notices.failed(reason));
  }

  notRemoved(reason: StoreFailure): void {
    this.once(`notRemoved ${reason}`, () => this.notices.notRemoved(reason));
  }

  settingsUnreadable(): void {
    this.once("settingsUnreadable", () => this.notices.settingsUnreadable());
  }

  databaseNewer(): void {
    this.once("databaseNewer", () => this.notices.databaseNewer());
  }

  settingRejected(name: string, value: unknown, using: unknown): void {
    this.once(`settingRejected ${name}`, () => this.notices.settingRejected(name, value, using));
  }

  keyTaken(key: string, holder: string): void {
    this.once(`keyTaken ${key}`, () => this.notices.keyTaken(key, holder));
  }

  autoRestore(on: boolean): void {
    this.notices.autoRestore(on);
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    this.notices.summary(summary);
  }

  usage(): void {
    this.notices.usage();
  }

  private once(key: string, tell: () => void): void {
    if (this.told.has(key)) return;
    this.told.add(key);
    tell();
  }
}
