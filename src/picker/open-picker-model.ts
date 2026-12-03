import type { Clock } from "../stash/clock.ts";
import type { Draft } from "../stash/draft.ts";
import type { DraftRanker } from "./draft-ranker.ts";
import type { DraftReader } from "../stash/draft-reader.ts";
import type { DraftRestore, RestoreHow } from "../stash/draft-restore.ts";
import type { DraftWriter } from "../stash/draft-writer.ts";
import type { PickerKey, PickerSnapshot } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerKeys } from "./picker-keys.ts";
import {
  lastDeleteUndone,
  pickerSnapshotOf,
  pickerStateFor,
  queryShortened,
  queryTyped,
  scopeCycled,
  selectedDeleted,
  selectedDraft,
  selectionMoved,
  visibleDrafts,
  type PickerState,
} from "./picker-state.ts";
import { filterFor, type Place, type Scope } from "../stash/scope.ts";
import type { StashNotices } from "../stash/stash-notices.ts";

export class OpenPickerModel implements PickerModel {
  private state: PickerState;
  private loaded: Draft[] | undefined;

  constructor(
    private readonly reader: DraftReader,
    private readonly ranker: DraftRanker,
    private readonly keys: PickerKeys,
    private readonly drafts: DraftRestore,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notDeleted" | "draftNotRemovedAsSeen">,
    private readonly clock: Clock,
    private readonly home: string | undefined,
    private readonly place: Place,
    scope: Scope,
  ) {
    this.state = pickerStateFor(scope);
  }

  snapshot(): PickerSnapshot {
    const visible = this.visible();
    const rows = this.ranker.rank(visible, this.state.query);
    return pickerSnapshotOf(this.state, visible, rows, this.clock.now(), this.home);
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
        this.state = selectedDeleted(this.state, this.rows());
        return "open";
      case "undo":
        this.state = lastDeleteUndone(this.state);
        return "open";
      case "close":
        this.commitDeletes();
        return "closed";
      case "move":
        this.state = selectionMoved(this.state, command.by, this.rows());
        return "open";
      case "type":
        this.state = queryTyped(this.state, command.text);
        return "open";
      case "backspace":
        this.state = queryShortened(this.state);
        return "open";
      case "cycle-scope":
        this.state = scopeCycled(this.state);
        this.loaded = undefined;
        return "open";
      case "ignore":
        return "open";
    }
  }

  private visible(): Draft[] {
    this.loaded ??= this.reader.list(filterFor(this.state.scope, this.place));
    return visibleDrafts(this.state, this.loaded);
  }

  private rows(): Draft[] {
    return this.ranker.rank(this.visible(), this.state.query);
  }

  private restore(how: RestoreHow): "open" | "closed" {
    const draft = selectedDraft(this.state, this.rows());
    if (draft === undefined) return "open";
    this.drafts.chosen(draft, how);
    this.commitDeletes();
    return "closed";
  }

  private commitDeletes(): void {
    if (this.state.deleted.length === 0) return;
    const removal = this.writer.remove(this.state.deleted);
    if ("failed" in removal) this.notices.notDeleted(removal.failed);
    else if (removal.removed < this.state.deleted.length) this.notices.draftNotRemovedAsSeen();
  }
}
