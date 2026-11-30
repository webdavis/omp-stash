import type { ContextLabel } from "./context-label.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import type { Age } from "./age.ts";
import type { Draft } from "./draft.ts";
import type { DraftRanker } from "./draft-ranker.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { Place, Scope } from "./scope.ts";
import type { ScopeFilters } from "./scope-filters.ts";

const NEXT_SCOPE: Record<Scope, Scope> = { path: "project", project: "all", all: "path" };

export class DraftList {
  private index = 0;
  private query = "";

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
    this.scope = NEXT_SCOPE[this.scope];
    this.index = 0;
  }

  move(by: -1 | 1): void {
    this.index = Math.max(0, Math.min(this.index + by, this.rows().length - 1));
  }

  private rows(): Draft[] {
    const drafts = this.reader.list(this.filters.filterFor(this.scope, this.place));
    return this.ranker.rank(
      drafts.filter((draft) => !this.deletes.has(draft.id)),
      this.query,
    );
  }

  snapshot(): PickerSnapshot {
    const drafts = this.rows();
    return {
      scope: this.scope,
      query: this.query,
      empty: drafts.length === 0 ? "nothing stashed" : undefined,
      rows: drafts.map((draft, index) => ({
        text: draft.text,
        age: this.age.since(draft.stashedAt),
        context: this.labels.of(draft.origin),
        selected: index === this.index,
      })),
    };
  }
}
