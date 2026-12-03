import type { Clock } from "./clock.ts";
import type { Draft } from "./draft.ts";
import type { DraftRanker } from "./draft-ranker.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftRestore, RestoreHow } from "./draft-restore.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { PickerKey, PickerSnapshot } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerKeys } from "./picker-keys.ts";
import { projectContextLabelOf } from "./project-context-label.ts";
import { relativeAgeOf } from "./relative-age.ts";
import { filterFor, SCOPES, type Place, type Scope } from "./scope.ts";
import type { StashNotices } from "./stash-notices.ts";

export class OpenPickerModel implements PickerModel {
  private index = 0;
  private query = "";
  private loaded: Draft[] | undefined;
  private readonly deleted: Draft[] = [];

  constructor(
    private readonly reader: DraftReader,
    private readonly ranker: DraftRanker,
    private readonly keys: PickerKeys,
    private readonly drafts: DraftRestore,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notDeleted">,
    private readonly clock: Clock,
    private readonly home: string | undefined,
    private readonly place: Place,
    private scope: Scope,
  ) {}

  snapshot(): PickerSnapshot {
    const drafts = this.rows();
    const position = this.position(drafts);
    const empty = this.shown().length === 0 ? "nothing stashed" : "no match";
    const now = this.clock.now();
    return {
      scope: this.scope,
      query: this.query,
      empty: drafts.length === 0 ? empty : undefined,
      rows: drafts.map((draft, index) => ({
        text: draft.text,
        age: relativeAgeOf(draft.stashedAt, now),
        context: projectContextLabelOf(draft.origin, this.home),
        selected: index === position,
      })),
    };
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
        this.deleted.pop();
        return "open";
      case "close":
        this.commitDeletes();
        return "closed";
      case "move": {
        const rows = this.rows();
        this.index = Math.max(0, Math.min(this.position(rows) + command.by, rows.length - 1));
        return "open";
      }
      case "type":
        this.query += command.text;
        this.index = 0;
        return "open";
      case "backspace":
        this.query = this.query.slice(0, -1);
        this.index = 0;
        return "open";
      case "cycle-scope":
        this.scope = SCOPES[(SCOPES.indexOf(this.scope) + 1) % SCOPES.length];
        this.loaded = undefined;
        this.index = 0;
        return "open";
      case "ignore":
        return "open";
    }
  }

  private shown(): Draft[] {
    this.loaded ??= this.reader.list(filterFor(this.scope, this.place));
    return this.loaded.filter((draft) => !this.deleted.some((gone) => gone.id === draft.id));
  }

  private rows(): Draft[] {
    return this.ranker.rank(this.shown(), this.query);
  }

  private position(rows: Draft[]): number {
    return Math.min(this.index, rows.length - 1);
  }

  private selected(): Draft | undefined {
    const rows = this.rows();
    return rows[this.position(rows)];
  }

  private restore(how: RestoreHow): "open" | "closed" {
    const draft = this.selected();
    if (draft === undefined) return "open";
    this.drafts.chosen(draft, how);
    this.commitDeletes();
    return "closed";
  }

  private hideSelected(): void {
    const draft = this.selected();
    if (draft !== undefined) this.deleted.push(draft);
  }

  private commitDeletes(): void {
    if (this.deleted.length === 0) return;
    const removal = this.writer.remove(this.deleted.map((draft) => draft.id));
    if ("failed" in removal) this.notices.notDeleted(removal.failed);
  }
}
