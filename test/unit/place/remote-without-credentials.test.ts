import { expect, test } from "bun:test";
import { remoteWithoutCredentials } from "../../../src/place/remote-without-credentials.ts";

test("a non-http remote keeps its user and loses its password", () => {
  expect(remoteWithoutCredentials("ssh://user:secret@github.com/webdavis/omp-stash.git")).toBe(
    "ssh://user@github.com/webdavis/omp-stash.git",
  );
});

test("the user and password of an http remote are both removed", () => {
  expect(remoteWithoutCredentials("http://user:secret@github.com/webdavis/omp-stash.git")).toBe(
    "http://github.com/webdavis/omp-stash.git",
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

test("a token in an https remote with an uppercase scheme is removed", () => {
  expect(remoteWithoutCredentials("HTTPS://TOKEN@example.invalid/repo")).toBe("HTTPS://example.invalid/repo");
});

test("a token in an https remote with a mixed-case scheme is removed", () => {
  expect(remoteWithoutCredentials("HtTpS://TOKEN@example.invalid/repo")).toBe("HtTpS://example.invalid/repo");
});

test("a token in an https remote with an explicit transport prefix is removed", () => {
  expect(remoteWithoutCredentials("https::https://TOKEN@example.invalid/repo")).toBe(
    "https::https://example.invalid/repo",
  );
});

test("the path of a remote stays whole after its credentials are removed", () => {
  expect(remoteWithoutCredentials("https://user:secret@example.invalid/org//repo:branch@tag")).toBe(
    "https://example.invalid/org//repo:branch@tag",
  );
});

test("a password with an at sign leaves nothing behind in an https remote", () => {
  expect(remoteWithoutCredentials("https://user:se@cret@example.invalid/repo")).toBe("https://example.invalid/repo");
});

test("a password with a colon and an at sign leaves nothing behind in a non-http remote", () => {
  expect(remoteWithoutCredentials("ssh://user:se:c@ret@example.invalid/repo")).toBe("ssh://user@example.invalid/repo");
});

test("a user with a paragraph separator leaves no token in an https remote", () => {
  expect(remoteWithoutCredentials("https://service\u2029account:dummy-token@example.invalid/repo")).toBe(
    "https://example.invalid/repo",
  );
});

test("a token in an https remote with a transport prefix that starts with a digit is removed", () => {
  expect(remoteWithoutCredentials("1-example::https://user:dummy-token@example.invalid/repo")).toBe(
    "1-example::https://example.invalid/repo",
  );
});

test("a user with an at sign keeps no password in a non-http remote", () => {
  expect(remoteWithoutCredentials("ssh://a@b:pw@host/repo")).toBe("ssh://a@b@host/repo");
});

test("a newline and a tab in the user information keep no password in a non-http remote", () => {
  expect(remoteWithoutCredentials("ssh://us\ner:pass\tword@example.invalid/repo")).toBe(
    "ssh://us\ner@example.invalid/repo",
  );
});

test("a newline and a tab in the user information leave nothing behind in an https remote", () => {
  expect(remoteWithoutCredentials("https://us\ner:dummy\t-token@example.invalid/repo")).toBe(
    "https://example.invalid/repo",
  );
});

test("an ssh remote with a port and no user stays whole", () => {
  expect(remoteWithoutCredentials("ssh://host:22/repo")).toBe("ssh://host:22/repo");
});

test("an https remote with a port and no user stays whole", () => {
  expect(remoteWithoutCredentials("https://host:8443/repo")).toBe("https://host:8443/repo");
});

test("a remote whose scheme starts with a digit keeps its user and loses its password", () => {
  expect(remoteWithoutCredentials("2ssh://user:secret@example.invalid/repo")).toBe("2ssh://user@example.invalid/repo");
});

test("a remote whose scheme holds an underscore is no url and keeps no user information", () => {
  expect(remoteWithoutCredentials("my_scheme://user:secret@example.invalid/repo")).toBe(
    "my_scheme://example.invalid/repo",
  );
});

test("a path inside an ext helper command stays whole", () => {
  expect(remoteWithoutCredentials("ext::git upload-pack /srv/https://release@backup/repo.git")).toBe(
    "ext::git upload-pack /srv/https://release@backup/repo.git",
  );
});

test("an fd helper remote stays whole", () => {
  expect(remoteWithoutCredentials("fd::17")).toBe("fd::17");
});
