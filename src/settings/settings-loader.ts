export interface SettingsLoader {
  load(cwd: string): Promise<void>;
}
