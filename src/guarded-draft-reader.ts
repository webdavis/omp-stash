import type { ChangeMarker } from "./change-marker.ts";
import type { Draft } from "./draft.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { ScopeFilter } from "./scope.ts";
import type { StashNotices } from "./stash-notices.ts";

export class GuardedDraftReader implements Pick<DraftReader, "list"> {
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
}
