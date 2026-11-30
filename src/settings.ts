import type { StashSettings } from "./stash-settings.ts";

export interface Settings {
  current(): StashSettings;
  load(cwd: string): Promise<void>;
}
