import type { Database } from "../../src/database/database.ts";

type Options = {
  failure?: { code: string };
  failOn?: string;
  answers?: Record<string, unknown[]>;
  dataVersion?: number;
};

export class DatabaseSpy implements Database {
  readonly messages: string[] = [];

  constructor(private readonly options: Options = {}) {}

  run(sql: string): void {
    this.messages.push(sql);
    this.failIfAsked(sql);
  }

  all<Row>(sql: string): Row[] {
    this.messages.push(sql);
    this.failIfAsked(sql);
    return (this.options.answers?.[sql] ?? []) as Row[];
  }

  inTransaction<Result>(work: () => Result): Result {
    this.messages.push("begin");
    try {
      return work();
    } finally {
      this.messages.push("end");
    }
  }

  dataVersion(): number {
    this.messages.push("dataVersion");
    this.failIfAsked("dataVersion");
    return this.options.dataVersion ?? 0;
  }

  close(): void {
    this.messages.push("close");
  }

  private failIfAsked(sql: string): void {
    const { failure, failOn } = this.options;
    if (failure && (failOn === undefined || sql.includes(failOn))) {
      throw Object.assign(new Error("database failed"), { code: failure.code });
    }
  }
}
