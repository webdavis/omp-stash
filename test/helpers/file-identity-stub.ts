import type { FileIdentity } from "../../src/file-identity.ts";

export class FileIdentityStub implements FileIdentity {
  identity: string | undefined = "1:1";

  current(): string | undefined {
    return this.identity;
  }
}
