import type { ChangeMarker } from "./change-marker.ts";
import type { Draft } from "./draft.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { ScopeFilter } from "./scope.ts";
import type { StashNotices } from "./stash-notices.ts";

export class GuardedDraftReader implements DraftReader, ChangeMarker {
  private lastMarker = 0;

  constructor(
    private readonly reader: Pick<DraftReader, "list" | "count">,
    private readonly marker: ChangeMarker,
    private readonly notices: Pick<StashNotices, "failed">,
  ) {}

  list(filter: ScopeFilter, limit?: number): Draft[] {
    try {
      return this.reader.list(filter, limit);
    } catch {
      this.notices.failed("unavailable");
      return [];
    }
  }

  count(filter: ScopeFilter): number {
    try {
      return this.reader.count(filter);
    } catch {
      this.notices.failed("unavailable");
      return 0;
    }
  }

  changeMarker(): number {
    try {
      this.lastMarker = this.marker.changeMarker();
    } catch {}
    return this.lastMarker;
  }
}
