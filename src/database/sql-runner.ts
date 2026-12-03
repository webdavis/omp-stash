export interface SqlRunner {
  run(sql: string, params?: unknown[]): void;
  all<Row>(sql: string, params?: unknown[]): Row[];
  inTransaction<Result>(work: () => Result): Result;
}
