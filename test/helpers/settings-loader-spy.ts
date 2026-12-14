import type { SettingsLoader } from "../../src/settings/settings-loader.ts";

export class SettingsLoaderSpy implements SettingsLoader {
  constructor(readonly messages: string[]) {}

  async load(cwd: string): Promise<void> {
    this.messages.push(`load ${cwd}`);
  }
}
