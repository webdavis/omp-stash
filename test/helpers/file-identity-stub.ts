import type { FileIdentity } from "../../src/file-identity.ts";

export class FileIdentityStub implements FileIdentity {
  constructor(public identity: string | undefined) {}

  current(): string | undefined {
    return this.identity;
  }
}
