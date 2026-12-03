import type { Settings } from "../settings/settings.ts";
import type { Switch } from "../settings/switch.ts";
import type { Workplace } from "../place/workplace.ts";

export class AutoRestoreSwitch implements Switch {
  private toggled: boolean | undefined;
  private toggledIn: string | undefined;

  constructor(
    private readonly settings: Settings,
    private readonly workplace: Pick<Workplace, "sessionId">,
  ) {}

  isOn(): boolean {
    return this.toggled ?? this.settings.current().autoRestore;
  }

  toggle(): boolean {
    this.toggled = !this.isOn();
    this.toggledIn = this.workplace.sessionId();
    return this.toggled;
  }

  enterSession(): void {
    if (this.workplace.sessionId() !== this.toggledIn) this.toggled = undefined;
  }
}
