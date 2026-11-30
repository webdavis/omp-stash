import type { DraftWriter } from "./draft-writer.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import type { PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";
import type { PickerList } from "./picker-list.ts";
import type { Restorer } from "./restorer.ts";

export class PickerSession {
  constructor(
    private readonly list: PickerList,
    private readonly deletes: PendingDeletes,
    private readonly keys: PickerKeys,
    private readonly restorer: Restorer,
    private readonly writer: DraftWriter,
  ) {}

  press(key: PickerKey): "open" | "closed" {
    this.keys.commandFor(key);
    const draft = this.list.selected();
    if (draft !== undefined) {
      this.restorer.insert(draft.text);
      this.writer.remove([draft.id]);
    }
    return "closed";
  }
}
