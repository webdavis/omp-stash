import type { Schema } from "../../src/schema.ts";

export class FailingSchemaStub implements Schema {
  constructor(private readonly error: Error) {}

  ensure(): "current" | "newer" {
    throw this.error;
  }
}
