import type { Settings } from "../../src/settings.ts";
import type { StashSettings } from "../../src/stash-settings.ts";

const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "alt+s",
  pickKey: "alt+shift+s",
  autoRestore: false,
  scope: "path",
};

export class SettingsStub implements Settings {
  constructor(public values: Partial<StashSettings> | undefined = {}) {}

  current(): StashSettings {
    if (this.values === undefined) throw new Error("the settings were asked");
    return { ...DEFAULTS, ...this.values };
  }

  async load(): Promise<void> {
    throw new Error("the settings were loaded");
  }
}
