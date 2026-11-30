import type { Settings } from "./settings.ts";
import type { Switch } from "./switch.ts";

export class SessionSwitch implements Switch {
  constructor(private readonly settings: Settings) {}

  isOn(): boolean {
    return this.settings.current().autoRestore;
  }

  toggle(): boolean {
    return false;
  }
}
