export type KeyUse = "stash" | "pick" | "stash a copy" | "swap";

export interface SetupNotices {
  settingRejected(name: string, value: unknown, using: unknown): void;
  settingsUnreadable(): void;
  databaseNewer(): void;
  keyTaken(key: string, holder: string, use: KeyUse): void;
}
