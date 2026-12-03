import type { PluginSettingsStore } from "../../src/settings/plugin-settings-store.ts";

export class PluginSettingsStoreSpy implements PluginSettingsStore {
  readonly messages: string[] = [];

  constructor(private readonly answer: Record<string, unknown> | Error) {}

  async read(plugin: string, cwd: string): Promise<Record<string, unknown>> {
    this.messages.push(`read ${plugin} ${cwd}`);
    if (this.answer instanceof Error) throw this.answer;
    return this.answer;
  }
}
