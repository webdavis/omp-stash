import type { DraftWriter } from "./draft-writer.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import type { PickerKey, PickerSnapshot } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerKeys } from "./picker-keys.ts";
import type { PickerList } from "./picker-list.ts";
import type { Restorer } from "./restorer.ts";
import type { StashNotices } from "./stash-notices.ts";

export class OpenPickerModel implements PickerModel {
  constructor(
    private readonly list: PickerList,
    private readonly deletes: PendingDeletes,
    private readonly keys: PickerKeys,
    private readonly restorer: Restorer,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notRemoved" | "notDeleted">,
  ) {}

  snapshot(): PickerSnapshot {
    return this.list.snapshot();
  }

  hints(): string[] {
    return this.keys.hints();
  }

  press(key: PickerKey): "open" | "closed" {
    const command = this.keys.commandFor(key);
    switch (command.do) {
      case "insert":
      case "prepend":
      case "append":
        return this.restore(command.do);
      case "delete":
        this.hideSelected();
        return "open";
      case "undo":
        this.deletes.undo();
        return "open";
      case "close":
        this.commitDeletes();
        return "closed";
      case "move":
        this.list.move(command.by);
        return "open";
      case "type":
        this.list.type(command.text);
        return "open";
      case "backspace":
        this.list.backspace();
        return "open";
      case "cycle-scope":
        this.list.cycleScope();
        return "open";
      case "ignore":
        return "open";
    }
  }

  private restore(how: "insert" | "prepend" | "append"): "open" | "closed" {
    const draft = this.list.selected();
    if (draft === undefined) return "open";
    this.restorer[how](draft.text);
    const removal = this.writer.remove([draft.id]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
    this.commitDeletes();
    return "closed";
  }

  private hideSelected(): void {
    const draft = this.list.selected();
    if (draft !== undefined) this.deletes.delete(draft);
  }

  private commitDeletes(): void {
    const ids = this.deletes.ids();
    if (ids.length === 0) return;
    const removal = this.writer.remove(ids);
    if ("failed" in removal) this.notices.notDeleted(removal.failed);
  }
}
