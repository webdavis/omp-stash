import type { PickerModel } from "./picker-model.ts";
import type { Place, Scope } from "./scope.ts";

export interface PickerSessions {
  open(place: Place, scope: Scope): PickerModel;
}
