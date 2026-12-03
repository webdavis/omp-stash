import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { SessionKind } from "./session-kind.ts";

type SessionContext = Pick<ExtensionContext, "hasUI"> & { agent: Pick<ExtensionContext["agent"], "kind"> };

const MAIN_AGENT = "main";

export class OmpSessionKind implements SessionKind {
  constructor(private readonly context: () => SessionContext) {}

  isInteractiveMain(): boolean {
    const { agent, hasUI } = this.context();
    return agent.kind === MAIN_AGENT && hasUI;
  }
}
