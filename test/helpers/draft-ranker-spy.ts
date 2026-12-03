import type { Draft } from "../../src/draft/draft.ts";
import type { DraftRanker } from "../../src/picker/draft-ranker.ts";

export class DraftRankerSpy implements DraftRanker {
  readonly messages: string[] = [];

  rank(drafts: Draft[], query: string): Draft[] {
    this.messages.push(`rank ${drafts.length} ${query}`);
    return drafts.filter((draft) => draft.text.includes(query));
  }
}
