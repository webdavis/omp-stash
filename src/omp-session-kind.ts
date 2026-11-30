import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";

type SessionContext = Pick<ExtensionContext, "hasUI"> & { agent: Pick<ExtensionContext["agent"], "kind"> };

export class OmpSessionKind {
  constructor(private readonly context: () => SessionContext) {}
}
