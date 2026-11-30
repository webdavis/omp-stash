import type { Draft } from "../../src/draft.ts";
import type { DraftReader } from "../../src/draft-reader.ts";
import type { ScopeFilter } from "../../src/scope.ts";

export class DraftReaderStub implements DraftReader {
  readonly messages: string[] = [];
  readonly filters: ScopeFilter[] = [];

  constructor(private readonly drafts: Draft[] | ((filter: ScopeFilter) => Draft[])) {}

  list(filter: ScopeFilter, limit?: number): Draft[] {
    this.messages.push(`list ${filter.kind} ${limit}`);
    this.filters.push(filter);
    return typeof this.drafts === "function" ? this.drafts(filter) : this.drafts;
  }

  count(filter: ScopeFilter): number {
    this.messages.push(`count ${filter.kind}`);
    this.filters.push(filter);
    return (typeof this.drafts === "function" ? this.drafts(filter) : this.drafts).length;
  }
}
