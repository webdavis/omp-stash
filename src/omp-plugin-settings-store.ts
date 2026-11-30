import type { PluginSettingsStore } from "./plugin-settings-store.ts";

export class OmpPluginSettingsStore implements PluginSettingsStore {
  constructor(private readonly getPluginSettings: (plugin: string, cwd: string) => Promise<Record<string, unknown>>) {}

  async read(plugin: string, cwd: string): Promise<Record<string, unknown>> {
    await this.getPluginSettings(plugin, cwd);
    return {};
  }
}
