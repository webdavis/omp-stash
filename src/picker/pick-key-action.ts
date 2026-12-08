import type { CurrentPlace } from "../place/current-place.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerView } from "./picker-view.ts";
import type { Place } from "../draft/scope.ts";
import type { SettingsLoader } from "../settings/settings-loader.ts";
import type { Workplace } from "../place/workplace.ts";

export class PickKeyAction implements KeyAction {
  private busy = false;

  constructor(
    private readonly places: CurrentPlace,
    private readonly settings: SettingsLoader,
    private readonly workplace: Pick<Workplace, "path">,
    private readonly open: (place: Place) => PickerModel,
    private readonly view: PickerView,
  ) {}

  async run(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.settings.load(this.workplace.path());
      await this.view.show(this.open(await this.places.now()));
    } finally {
      this.busy = false;
    }
  }
}
