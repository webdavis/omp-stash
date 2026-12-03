import type { SessionKind } from "../../src/session/session-kind.ts";

export class SessionKindStub implements SessionKind {
  constructor(private readonly interactiveMain: boolean) {}

  isInteractiveMain(): boolean {
    return this.interactiveMain;
  }
}
