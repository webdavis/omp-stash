import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Environment } from "./environment.ts";
import type { RealPaths } from "./real-paths.ts";

type WorkplaceContext = Pick<ExtensionContext, "cwd"> & {
  sessionManager: Pick<ExtensionContext["sessionManager"], "getSessionId">;
};

export class OmpWorkplace {
  constructor(
    private readonly context: () => WorkplaceContext,
    private readonly environment: Environment,
    private readonly realPaths: RealPaths,
  ) {}
}
