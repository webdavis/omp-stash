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
    const command = this.keys.commandFor(key);
    if (command.do === "close") {
      this.commitDeletes();
      return "closed";
    }
    if (command.do === "move") {
      this.list.move(command.by);
      return "open";
    }
    if (command.do === "type") {
      this.list.type(command.text);
      return "open";
    }
    if (command.do === "backspace") {
      this.list.backspace();
      return "open";
    }
    if (command.do === "cycle-scope") {
      this.list.cycleScope();
      return "open";
    }
    if (command.do === "undo") {
      this.deletes.undo();
      return "open";
    }
    const draft = this.list.selected();
    if (draft === undefined) return "open";
    if (command.do === "delete") {
      this.deletes.delete(draft);
      return "open";
    }
    if (command.do !== "insert" && command.do !== "prepend" && command.do !== "append") return "open";
    this.restorer[command.do](draft.text);
    this.writer.remove([draft.id]);
    this.commitDeletes();
    return "closed";
  }

  private commitDeletes(): void {
    const ids = this.deletes.ids();
    if (ids.length > 0) this.writer.remove(ids);
  }
}
