import { Database } from "bun:sqlite";

export class HandleSpy extends Database {
  readonly statements: string[] = [];

  constructor() {
    super(":memory:");
  }

  override run(sql: string, ...bindings: never[]) {
    this.statements.push(sql);
    return super.run(sql, ...bindings);
  }
}
