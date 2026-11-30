import type { Database } from "./database.ts";
import type { NewDraft } from "./draft.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { AddResult } from "./store-result.ts";

export class SqliteDraftStore implements Pick<DraftWriter, "add"> {
  constructor(private readonly database: Database) {}

  add(draft: NewDraft): AddResult {
    const stashed = this.database.inTransaction(() => {
      this.database.run("INSERT INTO drafts (text) VALUES (?)", [draft.text]);
      return this.database.all<{ id: number }>("SELECT last_insert_rowid() AS id")[0].id;
    });
    return { stashed };
  }
}
