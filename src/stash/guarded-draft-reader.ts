import type { Draft } from "../draft/draft.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { ScopeFilter } from "../draft/scope.ts";
import type { StashNotices } from "./stash-notices.ts";

export class GuardedDraftReader implements DraftReader {
  constructor(
    private readonly reader: DraftReader,
    private readonly notices: Pick<StashNotices, "unreadable">,
  ) {}

  list(filter: ScopeFilter, limit?: number): Draft[] {
    try {
      return this.reader.list(filter, limit);
    } catch {
      this.notices.unreadable("unavailable");
      return [];
    }
  }

  count(filter: ScopeFilter): number {
    try {
      return this.reader.count(filter);
    } catch {
      this.notices.unreadable("unavailable");
      return 0;
    }
  }
}
