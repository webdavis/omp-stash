import type { FileIdentity } from "./file-identity.ts";
import type { StashPath } from "./stash-path.ts";

type FileStatus = { dev: number | bigint; ino: number | bigint };

export class NodeFileIdentity implements FileIdentity {
  constructor(
    private readonly path: StashPath,
    private readonly status: (path: string) => FileStatus | undefined,
  ) {}

  current(): string | undefined {
    const status = this.status(this.path.get());
    return status && `${status.dev}:${status.ino}`;
  }
}
