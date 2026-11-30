export class OmpPluginSettingsStore {
  constructor(private readonly getPluginSettings: (plugin: string, cwd: string) => Promise<Record<string, unknown>>) {}
}
