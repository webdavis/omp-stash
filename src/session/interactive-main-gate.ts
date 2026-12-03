import type { SessionKind } from "./session-kind.ts";

export class InteractiveMainGate {
  constructor(private readonly session: SessionKind) {}

  guard<Args extends unknown[]>(run: (...args: Args) => Promise<void>): (...args: Args) => Promise<void> {
    return async (...args: Args): Promise<void> => {
      if (this.session.isInteractiveMain()) await run(...args);
    };
  }
}
