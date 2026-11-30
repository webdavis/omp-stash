import type { SetupNotices } from "../../../src/setup-notices.ts";

export class SilentSetupNotices implements SetupNotices {
  settingRejected(): void {}

  settingsUnreadable(): void {}

  databaseNewer(): void {}

  keyTaken(): void {}
}
