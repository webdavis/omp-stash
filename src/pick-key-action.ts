import type { CurrentPlace } from "./current-place.ts";
import type { KeyAction } from "./key-action.ts";
import type { PickerSessions } from "./picker-sessions.ts";
import type { PickerView } from "./picker-view.ts";
import type { Settings } from "./settings.ts";

export class PickKeyAction implements KeyAction {
  constructor(
    private readonly places: CurrentPlace,
    private readonly settings: Settings,
    private readonly sessions: PickerSessions,
    private readonly view: PickerView,
  ) {}

  async run(): Promise<void> {
    const place = await this.places.now();
    const model = this.sessions.open(place, this.settings.current().scope);
    await this.view.show(model);
  }
}
