import type { Settings } from "../../src/settings/settings.ts";
import { DEFAULT_SETTINGS, type StashSettings } from "../../src/settings/stash-settings.ts";

export class SettingsStub implements Settings {
  constructor(public values: Partial<StashSettings> | undefined) {}

  current(): StashSettings {
    if (this.values === undefined) throw new Error("the settings were asked");
    return { ...DEFAULT_SETTINGS, ...this.values };
  }
}
