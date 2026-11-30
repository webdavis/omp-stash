import type { Workplace } from "../../src/workplace.ts";

export type WorkplaceFields = { path: string; session?: string; profile?: string };

export class WorkplaceStub implements Workplace {
  constructor(private readonly fields: WorkplaceFields | undefined) {}

  path(): string {
    return this.asked().path;
  }

  sessionId(): string | undefined {
    return this.asked().session;
  }

  profile(): string | undefined {
    return this.asked().profile;
  }

  private asked(): WorkplaceFields {
    if (this.fields === undefined) throw new Error("the workplace was asked");
    return this.fields;
  }
}
