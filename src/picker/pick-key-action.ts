import type { CurrentPlace } from "../place/current-place.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerView } from "./picker-view.ts";
import type { Place } from "../stash/scope.ts";

export class PickKeyAction implements KeyAction {
  constructor(
    private readonly places: CurrentPlace,
    private readonly open: (place: Place) => PickerModel,
    private readonly view: PickerView,
  ) {}

  async run(): Promise<void> {
    await this.view.show(this.open(await this.places.now()));
  }
}
