import type { DraftWriter } from "./draft-writer.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import { OpenPickerModel } from "./open-picker-model.ts";
import type { PickerKeys } from "./picker-keys.ts";
import type { PickerList } from "./picker-list.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerSessions } from "./picker-sessions.ts";
import type { Restorer } from "./restorer.ts";
import type { Place, Scope } from "./scope.ts";

export class DraftPickerSessions implements PickerSessions {
  constructor(
    private readonly makeDeletes: () => PendingDeletes,
    private readonly makeList: (deletes: PendingDeletes, place: Place, scope: Scope) => PickerList,
    private readonly keys: PickerKeys,
    private readonly restorer: Restorer,
    private readonly writer: DraftWriter,
  ) {}

  open(place: Place, scope: Scope): PickerModel {
    const deletes = this.makeDeletes();
    const list = this.makeList(deletes, place, scope);
    return new OpenPickerModel(list, deletes, this.keys, this.restorer, this.writer);
  }
}
