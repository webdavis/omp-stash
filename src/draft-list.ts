import type { ContextLabel } from "./context-label.ts";
import type { PendingDeletes } from "./pending-deletes.ts";
import type { Age } from "./age.ts";
import type { DraftRanker } from "./draft-ranker.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { Place, Scope } from "./scope.ts";
import type { ScopeFilters } from "./scope-filters.ts";

export class DraftList {
  private index = 0;

  constructor(
    private readonly reader: DraftReader,
    private readonly ranker: DraftRanker,
    private readonly filters: ScopeFilters,
    private readonly deletes: PendingDeletes,
    private readonly age: Age,
    private readonly labels: ContextLabel,
    private readonly place: Place,
    private readonly scope: Scope,
  ) {}

  move(by: -1 | 1): void {
    this.index += by;
  }

  snapshot(): PickerSnapshot {
    const drafts = this.reader.list(this.filters.filterFor(this.scope, this.place));
    return {
      scope: this.scope,
      query: "",
      rows: drafts.map((draft, index) => ({
        text: draft.text,
        age: this.age.since(draft.stashedAt),
        context: this.labels.of(draft.origin),
        selected: index === this.index,
      })),
    };
  }
}
