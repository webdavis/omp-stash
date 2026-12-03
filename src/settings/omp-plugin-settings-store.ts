import type { PluginSettingsStore } from "./plugin-settings-store.ts";

export class OmpPluginSettingsStore implements PluginSettingsStore {
  constructor(private readonly getPluginSettings: (plugin: string, cwd: string) => Promise<Record<string, unknown>>) {}

  read(plugin: string, cwd: string): Promise<Record<string, unknown>> {
    return this.getPluginSettings(plugin, cwd);
  }
}
