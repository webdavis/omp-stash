import type { Clipboard } from "../clipboard/clipboard.ts";
import type { ChangeMarker } from "../draft/change-marker.ts";
import type { Clock } from "../clock/clock.ts";
import { isBlank } from "../draft/blank-text.ts";
import type { Draft } from "../draft/draft.ts";
import { joinedTextOf } from "../draft/joined-text.ts";
import type { DraftRanker, Ranked } from "./draft-ranker.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { DraftRestore, RestoreHow } from "../stash/draft-restore.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { PickerHint, PickerKey, PickerSnapshot } from "./picker.ts";
import type { PickerAnswer, PickerModel } from "./picker-model.ts";
import type { PickerKeys } from "./picker-keys.ts";
import type { PointerButton, PointerTarget } from "./pointer.ts";
import {
  actedOnDrafts,
  chosenMarked,
  draftChosen,
  helpToggled,
  lastDeleteUndone,
  pickerSnapshotOf,
  pickerStateFor,
  positionOf,
  goneMarksForgotten,
  previewScrolled,
  previewOpened,
  previewToggled,
  queryEdited,
  queryTyped,
  rawToggled,
  rowChosen,
  scopeChosen,
  scopeCycled,
  selectedDeleted,
  selectedDraft,
  selectionMoved,
  type PickerList,
  type PickerState,
} from "./picker-state.ts";
import { filterFor, SCOPES, type Place, type Scope } from "../draft/scope.ts";
import type { DraftEditor, DraftEditors } from "../editor/draft-editor.ts";
import type { Admission } from "../stash/admission.ts";
import type { PreviewMemory } from "./preview-memory.ts";
import type { StashNotices } from "../stash/stash-notices.ts";

const CANCEL_HINT = "cancel";
const DISCARD_HINT = "discard changes";
const ROWS_PER_WHEEL_STEP = 3;

type Editing = { draft: Draft; editor: DraftEditor; discard: boolean };

export class OpenPickerModel implements PickerModel {
  private state: PickerState;
  private loaded: PickerList | undefined;
  private previewMax = 0;
  private editing: Editing | undefined;
  private handedOff: readonly Draft[] = [];
  private seen: number | undefined;

  constructor(
    private readonly reader: DraftReader,
    private readonly ranker: DraftRanker,
    private readonly keys: PickerKeys,
    private readonly drafts: DraftRestore,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<
      StashNotices,
      "notDeleted" | "draftNotRemovedAsSeen" | "emptyDraft" | "refused" | "failed" | "noEditor" | "copied"
    >,
    private readonly memory: PreviewMemory,
    private readonly editors: DraftEditors,
    private readonly admission: Admission,
    private readonly clipboard: Clipboard,
    private readonly marker: ChangeMarker,
    private readonly clock: Clock,
    private readonly home: string | undefined,
    private readonly place: Place,
    scope: Scope,
  ) {
    this.state = pickerStateFor(scope, memory.shown());
  }

  snapshot(): PickerSnapshot {
    const list = this.list();
    const snapshot = pickerSnapshotOf(this.state, list, this.ranked(list), this.clock.now(), this.home);
    return this.editing
      ? { ...snapshot, editing: { ...this.editing.editor.view(), discard: this.editing.discard } }
      : snapshot;
  }

  hints(): PickerHint[] {
    if (!this.editing) return this.keys.hints();
    const discard = this.editing.discard;
    return this.keys
      .editHints()
      .map((hint) => (discard && hint.does === CANCEL_HINT ? { ...hint, does: DISCARD_HINT } : hint));
  }

  refresh(): boolean {
    if (this.loaded === undefined || this.marker.changeMarker() === this.seen) return false;
    const rows = this.rows();
    this.reloaded(rows[positionOf(this.state, rows)]);
    this.state = goneMarksForgotten(this.state, this.list().drafts);
    return true;
  }

  previewLimit(max: number): void {
    this.previewMax = max;
  }

  handoff(): string[] {
    return this.editing ? [this.editing.editor.view().text] : this.handedOff.map((draft) => draft.text);
  }

  returned(texts: (string | undefined)[] | "no editor"): void {
    if (texts === "no editor") {
      this.notices.noEditor();
      return;
    }
    if (this.editing) {
      const [text] = texts;
      if (text !== undefined) this.editing.editor.replace(text);
      return;
    }
    const chosen = selectedDraft(this.state, this.rows());
    this.handedOff.forEach((draft, index) => {
      const text = texts[index];
      if (text !== undefined && text !== draft.text && !isBlank(text)) this.written(draft, text);
    });
    this.handedOff = [];
    this.reloaded(chosen);
  }

  press(key: PickerKey): PickerAnswer {
    if (this.editing) return this.pressEditing(this.editing, key);
    const command = this.keys.commandFor(key);
    switch (command.do) {
      case "insert":
      case "prepend":
      case "append":
        return this.restore(command.do);
      case "insert-keep":
        return this.keep();
      case "copy":
        this.copy();
        return "open";
      case "mark":
        this.state = chosenMarked(this.state, this.rows());
        return "open";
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
      case "scroll-preview":
        this.state = previewScrolled(this.state, command.by, this.rows(), this.previewMax);
        return "open";
      case "type":
        this.state = queryTyped(this.state, command.text);
        return "open";
      case "edit":
        this.state = queryEdited(this.state, command.edit);
        return "open";
      case "cycle-scope":
        this.state = scopeCycled(this.state);
        this.loaded = undefined;
        return "open";
      case "help":
        this.state = helpToggled(this.state);
        return "open";
      case "preview":
        this.state = previewToggled(this.state);
        this.memory.remember(this.state.preview);
        return "open";
      case "raw":
        this.state = rawToggled(this.state);
        return "open";
      case "edit-draft":
        this.startEditing();
        return "open";
      case "external":
        this.handedOff = actedOnDrafts(this.state, this.rows());
        return this.handedOff.length > 0 ? "external" : "open";
      case "ignore":
        return "open";
    }
  }

  point(target: PointerTarget, button: PointerButton): PickerAnswer {
    if (this.editing) return "open";
    if (button === "wheel-up" || button === "wheel-down") {
      this.wheeled(target, button === "wheel-up" ? -1 : 1);
      return "open";
    }
    if (button !== "left") return "open";
    if (target.on === "row") return this.clicked(target.index);
    if (target.on === "tab" && target.scope !== this.state.scope) {
      this.state = scopeChosen(this.state, target.scope);
      this.loaded = undefined;
    }
    return "open";
  }

  private wheeled(target: PointerTarget, by: -1 | 1): void {
    const rows = this.rows();
    if (target.on === "preview")
      this.state = previewScrolled(this.state, by * ROWS_PER_WHEEL_STEP, rows, this.previewMax);
    else if (target.on !== "tab") this.state = selectionMoved(this.state, by, rows);
  }

  private clicked(index: number): PickerAnswer {
    if (positionOf(this.state, this.rows()) === index) return this.restore("insert");
    this.state = rowChosen(this.state, index);
    return "open";
  }

  private pressEditing(editing: Editing, key: PickerKey): PickerAnswer {
    switch (this.keys.editCommandFor(key) ?? this.plainCancel(editing, key)) {
      case "save":
        this.save(editing);
        break;
      case "external":
        return "external";
      case "cancel":
        if (editing.discard || editing.editor.view().text === editing.draft.text) this.editing = undefined;
        else editing.discard = true;
        break;
      case undefined:
        editing.discard = false;
        editing.editor.press(key);
    }
    return "open";
  }

  private plainCancel(editing: Editing, key: PickerKey): "cancel" | undefined {
    const closes = editing.editor.view().mode === "plain" && this.keys.commandFor(key).do === "close";
    return closes ? "cancel" : undefined;
  }

  private save({ draft, editor }: Editing): void {
    const { text } = editor.view();
    if (isBlank(text)) {
      this.notices.emptyDraft();
      return;
    }
    if (!this.written(draft, text)) return;
    this.editing = undefined;
    this.reloaded(draft);
  }

  private written(draft: Draft, text: string): boolean {
    const verdict = this.admission.check(text);
    if (!verdict.admitted) {
      this.notices.refused(verdict.reason);
      return false;
    }
    const result = this.writer.update(draft, text);
    if ("failed" in result) {
      this.notices.failed(result.failed);
      return false;
    }
    if (result.updated === 0) this.notices.draftNotRemovedAsSeen();
    return true;
  }

  private reloaded(chosen: Draft | undefined): void {
    this.loaded = undefined;
    if (chosen) this.state = draftChosen(this.state, chosen.id, this.rows());
  }

  private startEditing(): void {
    const draft = selectedDraft(this.state, this.rows());
    if (draft === undefined) return;
    this.editing = { draft, editor: this.editors.open(draft.text), discard: false };
    this.state = previewOpened(this.state);
  }

  private list(): PickerList {
    if (this.loaded === undefined) {
      this.seen = this.marker.changeMarker();
      this.loaded = {
        drafts: this.reader.list(filterFor(this.state.scope, this.place)),
        scopes: SCOPES.map((scope) => ({ scope, count: this.reader.count(filterFor(scope, this.place)) })),
      };
    }
    return this.loaded;
  }

  private rows(): Draft[] {
    return this.ranked(this.list()).map(({ draft }) => draft);
  }

  private ranked(list: PickerList): Ranked[] {
    return this.ranker.rank(list.drafts, this.state.query);
  }

  private restore(how: RestoreHow): "open" | "closed" {
    const drafts = actedOnDrafts(this.state, this.rows());
    if (drafts.length === 0) return "open";
    const outcome = this.drafts.chosen(drafts, how);
    this.commitDeletes(outcome === "changed in stash");
    return "closed";
  }

  private keep(): "open" | "closed" {
    const drafts = actedOnDrafts(this.state, this.rows());
    if (drafts.length === 0) return "open";
    this.drafts.copied(drafts, "insert");
    this.commitDeletes();
    return "closed";
  }

  private copy(): void {
    const drafts = actedOnDrafts(this.state, this.rows());
    if (drafts.length === 0) return;
    this.clipboard.copy(joinedTextOf(drafts));
    this.notices.copied(drafts.length);
  }

  private commitDeletes(changed = false): void {
    if (this.state.deleted.length > 0) {
      const removal = this.writer.remove(this.state.deleted);
      if ("failed" in removal) this.notices.notDeleted(removal.failed);
      else changed ||= removal.removed < this.state.deleted.length;
    }
    if (changed) this.notices.draftNotRemovedAsSeen();
  }
}
