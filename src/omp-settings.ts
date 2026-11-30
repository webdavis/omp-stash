import type { PluginSettingsStore } from "./plugin-settings-store.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { StashSettings } from "./stash-settings.ts";

const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "alt+s",
  pickKey: "alt+shift+s",
  autoRestore: false,
  scope: "path",
};

export class OmpSettings {
  constructor(
    private readonly store: PluginSettingsStore,
    private readonly notices: Pick<SetupNotices, "settingRejected" | "settingsUnreadable">,
  ) {}

  current(): StashSettings {
    return DEFAULTS;
  }
}
