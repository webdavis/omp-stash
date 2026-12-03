import { expect, test } from "bun:test";
import { remoteWithoutCredentials } from "../../src/remote-without-credentials.ts";

test("a remote loses its password", () => {
  expect(remoteWithoutCredentials("https://user:secret@github.com/webdavis/omp-stash.git")).toBe(
    "https://user@github.com/webdavis/omp-stash.git",
  );
});

test("an ssh remote stays whole", () => {
  expect(remoteWithoutCredentials("ssh://git@github.com/webdavis/omp-stash.git")).toBe(
    "ssh://git@github.com/webdavis/omp-stash.git",
  );
});

test("an scp-style remote stays whole", () => {
  expect(remoteWithoutCredentials("git@github.com:webdavis/omp-stash.git")).toBe(
    "git@github.com:webdavis/omp-stash.git",
  );
});

test("a token as the only user of an https remote is removed", () => {
  expect(remoteWithoutCredentials("https://TOKEN@github.com/webdavis/omp-stash.git")).toBe(
    "https://github.com/webdavis/omp-stash.git",
  );
});
