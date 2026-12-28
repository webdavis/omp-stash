import type { Draft } from "../../src/draft/draft.ts";
import type { DraftRanker, Ranked } from "../../src/picker/draft-ranker.ts";

export class DraftRankerSpy implements DraftRanker {
  readonly messages: string[] = [];

  rank(drafts: Draft[], query: string): Ranked[] {
    this.messages.push(`rank ${drafts.length} ${query}`);
    return drafts.flatMap((draft) => {
      const at = draft.text.indexOf(query);
      if (at < 0) return [];
      return [{ draft, hits: Array.from({ length: query.length }, (_, index) => at + index) }];
    });
  }
}
