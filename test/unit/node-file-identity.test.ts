import { expect, test } from "bun:test";
import { NodeFileIdentity } from "../../src/node-file-identity.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { disk } = makeSUT({ dev: 5, ino: 77 });

  expect(disk.messages).toEqual([]);
});

test("the identity names the device and inode of the stash file", () => {
  const { sut, disk } = makeSUT({ dev: 5, ino: 77 });

  const identity = sut.current();

  expect(identity).toBe("5:77");
  expect(disk.messages).toEqual(["status /data/stash.db"]);
});

test("a missing stash file has no identity", () => {
  const { sut } = makeSUT(undefined);

  const identity = sut.current();

  expect(identity).toBeUndefined();
});

class DiskStub {
  readonly messages: string[] = [];

  constructor(private readonly found: { dev: number; ino: number } | undefined) {}

  status = (path: string) => {
    this.messages.push(`status ${path}`);
    return this.found;
  };
}

function makeSUT(found: { dev: number; ino: number } | undefined) {
  const disk = new DiskStub(found);
  const path = new StashPathStub("/data/stash.db");
  const sut = new NodeFileIdentity(path, disk.status);
  trackForMemoryLeaks(sut, "NodeFileIdentity");
  trackForMemoryLeaks(disk, "DiskStub");
  trackForMemoryLeaks(path, "StashPathStub");
  return { sut, disk };
}
