import type { Settings } from "./settings.ts";
import type { Switch } from "./switch.ts";

export class AutoRestoreSwitch implements Switch {
  private toggled: boolean | undefined;

  constructor(private readonly settings: Settings) {}

  isOn(): boolean {
    return this.toggled ?? this.settings.current().autoRestore;
  }

  toggle(): boolean {
    this.toggled = !this.isOn();
    return this.toggled;
  }

  enterSession(): void {
    this.toggled = undefined;
  }
}
