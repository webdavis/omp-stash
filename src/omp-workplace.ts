import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Workplace } from "./workplace.ts";
import type { Environment } from "./environment.ts";
import type { RealPaths } from "./real-paths.ts";

type WorkplaceContext = Pick<ExtensionContext, "cwd"> & {
  sessionManager: Pick<ExtensionContext["sessionManager"], "getSessionId">;
};

export class OmpWorkplace implements Pick<Workplace, "path" | "sessionId"> {
  constructor(
    private readonly context: () => WorkplaceContext,
    private readonly environment: Environment,
    private readonly realPaths: RealPaths,
  ) {}

  path(): string {
    return this.realPaths.realPath(this.context().cwd);
  }

  sessionId(): string {
    return this.context().sessionManager.getSessionId();
  }
}
