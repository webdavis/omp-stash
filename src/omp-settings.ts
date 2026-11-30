import type { PluginSettingsStore } from "./plugin-settings-store.ts";
import type { SetupNotices } from "./setup-notices.ts";

export class OmpSettings {
  constructor(
    private readonly store: PluginSettingsStore,
    private readonly notices: Pick<SetupNotices, "settingRejected" | "settingsUnreadable">,
  ) {}
}
