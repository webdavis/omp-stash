import type { PendingDeletes } from "./pending-deletes.ts";
import type { PickerList } from "./picker-list.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerSessions } from "./picker-sessions.ts";
import type { Place, Scope } from "./scope.ts";

export class DraftPickerSessions implements PickerSessions {
  constructor(
    private readonly makeDeletes: () => PendingDeletes,
    private readonly makeList: (deletes: PendingDeletes, place: Place, scope: Scope) => PickerList,
    private readonly makeModel: (list: PickerList, deletes: PendingDeletes) => PickerModel,
  ) {}

  open(place: Place, scope: Scope): PickerModel {
    const deletes = this.makeDeletes();
    return this.makeModel(this.makeList(deletes, place, scope), deletes);
  }
}
