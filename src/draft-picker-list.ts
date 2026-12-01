import type { ContextLabel } from "./context-label.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import type { Age } from "./age.ts";
import type { Draft } from "./draft.ts";
import type { DraftRanker } from "./draft-ranker.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { PickerList } from "./picker-list.ts";
import { SCOPES, type Place, type Scope } from "./scope.ts";
import type { ScopeFilters } from "./scope-filters.ts";

function scopeAfter(scope: Scope): Scope {
  return SCOPES[(SCOPES.indexOf(scope) + 1) % SCOPES.length];
}

export class DraftPickerList implements PickerList {
  private index = 0;
  private query = "";
  private loaded: Draft[] | undefined;

  constructor(
    private readonly reader: DraftReader,
    private readonly ranker: DraftRanker,
    private readonly filters: ScopeFilters,
    private readonly deletes: PendingDeletes,
    private readonly age: Age,
    private readonly labels: ContextLabel,
    private readonly place: Place,
    private scope: Scope,
  ) {}

  type(text: string): void {
    this.query += text;
    this.index = 0;
  }

  backspace(): void {
    this.query = this.query.slice(0, -1);
    this.index = 0;
  }

  cycleScope(): void {
    this.scope = scopeAfter(this.scope);
    this.loaded = undefined;
    this.index = 0;
  }

  move(by: -1 | 1): void {
    this.index = Math.max(0, Math.min(this.position() + by, this.rows().length - 1));
  }

  private shown(): Draft[] {
    this.loaded ??= this.reader.list(this.filters.filterFor(this.scope, this.place));
    return this.loaded.filter((draft) => !this.deletes.has(draft.id));
  }

  private position(): number {
    return Math.min(this.index, this.rows().length - 1);
  }

  private rows(): Draft[] {
    return this.ranker.rank(this.shown(), this.query);
  }

  selected(): Draft | undefined {
    return this.rows()[this.position()];
  }

  snapshot(): PickerSnapshot {
    const drafts = this.rows();
    const empty = this.shown().length === 0 ? "nothing stashed" : "no match";
    return {
      scope: this.scope,
      query: this.query,
      empty: drafts.length === 0 ? empty : undefined,
      rows: drafts.map((draft, index) => ({
        text: draft.text,
        age: this.age.since(draft.stashedAt),
        context: this.labels.of(draft.origin),
        selected: index === this.position(),
      })),
    };
  }
}
