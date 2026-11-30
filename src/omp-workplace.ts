import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Workplace } from "./workplace.ts";
import type { Environment } from "./environment.ts";
import type { RealPaths } from "./real-paths.ts";

const PROFILE_VARIABLE = "OMP_PROFILE";

type WorkplaceContext = Pick<ExtensionContext, "cwd"> & {
  sessionManager: Pick<ExtensionContext["sessionManager"], "getSessionId">;
};

export class OmpWorkplace implements Workplace {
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

  profile(): string | undefined {
    return this.environment.get(PROFILE_VARIABLE) || undefined;
  }
}
