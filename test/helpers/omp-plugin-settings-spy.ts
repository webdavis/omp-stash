export class OmpPluginSettingsSpy {
  readonly messages: string[] = [];

  getPluginSettings = async (plugin: string, cwd: string): Promise<Record<string, unknown>> => {
    this.messages.push(`getPluginSettings ${plugin} ${cwd}`);
    return { stashKey: "alt+s" };
  };
}
