import { expect, test } from "bun:test";
import { SqliteDraftReader } from "../../../src/database/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "../../../src/database/sqlite-draft-writer.ts";
import { UserVersionSchema } from "../../../src/database/user-version-schema.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { newDraft } from "../../helpers/drafts.ts";
import { memoryDatabase } from "../../helpers/memory-database.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT();

  expect(database.messages).toEqual([]);
});

test("a stored draft reads back with its text and origin", () => {
  const { sut, writer } = makeSUT();
  const origin = {
    path: "/work/app/src",
    project: {
      root: "/work/app",
      name: "app",
      branch: "feat/x",
      repo: "abc123",
      remote: "https://example.com/app.git",
    },
    session: "session-1",
    profile: "work",
  };
  writer.add(newDraft("half a thought", origin));

  const drafts = sut.list(EVERYTHING);

  expect(drafts).toMatchObject([{ id: 1, text: "half a thought", origin }]);
});

test("the database fills in the time", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("timed"));

  const [draft] = sut.list(EVERYTHING);

  expect(Math.abs(Date.now() - (draft?.stashedAt?.getTime() ?? 0))).toBeLessThan(60_000);
});

test("list is newest first by id", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("first"));
  writer.add(newDraft("second"));
  writer.add(newDraft("third"));

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["third", "second", "first"]);
});

test("list under path returns that path's drafts only", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("here", { path: "/work/a" }));
  writer.add(newDraft("there", { path: "/work/b" }));

  const texts = sut.list({ kind: "path", path: "/work/a" }).map((draft) => draft.text);

  expect(texts).toEqual(["here"]);
});

test("list under all returns every draft", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("here", { path: "/work/a" }));
  writer.add(newDraft("there", { path: "/work/b" }));
  writer.add(newDraft("nowhere"));

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["nowhere", "there", "here"]);
});

test("a draft with no path shows under all and not under path", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("lost"));

  const underPath = sut.list({ kind: "path", path: "/work/a" });
  const underAll = sut.list(EVERYTHING);

  expect(underPath).toEqual([]);
  expect(underAll).toHaveLength(1);
});

test("list under project matches the project root", () => {
  const { sut, writer } = makeSUT();
  const inApp = { root: "/work/app", name: "app" };
  writer.add(newDraft("in app", { path: "/work/app/src", project: inApp }));
  writer.add(newDraft("in lib", { path: "/work/lib", project: { root: "/work/lib", name: "lib" } }));

  const texts = sut.list({ kind: "project", key: "/work/app" }).map((draft) => draft.text);

  expect(texts).toEqual(["in app"]);
});

test("list under project matches the path when there is no project root", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("no project", { path: "/scratch" }));
  writer.add(newDraft("other", { path: "/elsewhere" }));

  const texts = sut.list({ kind: "project", key: "/scratch" }).map((draft) => draft.text);

  expect(texts).toEqual(["no project"]);
});

test("list under project with a repository returns the drafts of all its worktrees", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("in main", { path: "/work/app", project: { root: "/work/app", name: "app", repo: REPO } }));
  writer.add(
    newDraft("in tree", { path: "/work/app-wt", project: { root: "/work/app-wt", name: "app-wt", repo: REPO } }),
  );
  writer.add(
    newDraft("in lib", { path: "/work/lib", project: { root: "/work/lib", name: "lib", repo: "/work/lib/.git" } }),
  );

  const texts = sut.list({ kind: "project", key: "/work/app-wt", repo: REPO }).map((draft) => draft.text);

  expect(texts).toEqual(["in tree", "in main"]);
});

test("count under project with a repository counts the drafts of all its worktrees", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("in main", { path: "/work/app", project: { root: "/work/app", name: "app", repo: REPO } }));
  writer.add(
    newDraft("in tree", { path: "/work/app-wt", project: { root: "/work/app-wt", name: "app-wt", repo: REPO } }),
  );
  writer.add(
    newDraft("in lib", { path: "/work/lib", project: { root: "/work/lib", name: "lib", repo: "/work/lib/.git" } }),
  );

  expect(sut.count({ kind: "project", key: "/work/app-wt", repo: REPO })).toBe(2);
});

test("a draft with no recorded repository shows only in its own worktree", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("in main", { path: "/work/app", project: { root: "/work/app", name: "app" } }));
  writer.add(newDraft("in tree", { path: "/work/app-wt", project: { root: "/work/app-wt", name: "app-wt" } }));

  const texts = sut.list({ kind: "project", key: "/work/app-wt", repo: REPO }).map((draft) => draft.text);

  expect(texts).toEqual(["in tree"]);
});

test("list stops at the limit", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("first"));
  writer.add(newDraft("second"));
  writer.add(newDraft("third"));

  const texts = sut.list(EVERYTHING, 2).map((draft) => draft.text);

  expect(texts).toEqual(["third", "second"]);
});

test("count matches what list would return", () => {
  const { sut, writer } = makeSUT();
  writer.add(newDraft("here", { path: "/work/a" }));
  writer.add(newDraft("there", { path: "/work/a" }));
  writer.add(newDraft("elsewhere", { path: "/work/b" }));
  const filter = { kind: "path", path: "/work/a" } as const;

  const count = sut.count(filter);

  expect(count).toBe(sut.list(filter).length);
  expect(count).toBe(2);
});

test("an empty optional column reads as absent", () => {
  const { sut, handle } = makeSUT();
  handle.run("INSERT INTO drafts (text, path, branch, session) VALUES ('bare', '', '', NULL)");

  const [draft] = sut.list(EVERYTHING);

  expect(draft?.origin).toEqual({});
});

test("a row the store cannot read is skipped and the others show", () => {
  const { sut, handle } = makeSUT({ unchecked: true });
  handle.run("INSERT INTO drafts (text) VALUES (NULL)");
  handle.run("INSERT INTO drafts (text) VALUES ('readable')");

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["readable"]);
});

test.each([
  ["a number", "42"],
  ["a blob", "X'6f6e65'"],
])("a row whose text is %s is skipped and the others show", (_, value) => {
  const { sut, handle } = makeSUT({ unchecked: true });
  handle.run(`INSERT INTO drafts (text) VALUES (${value})`);
  handle.run("INSERT INTO drafts (text) VALUES ('readable')");

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["readable"]);
});

test("a time the store cannot read still shows the draft", () => {
  const { sut, handle } = makeSUT({ unchecked: true });
  handle.run("INSERT INTO drafts (text, stashed_at) VALUES ('timeless', 'not a time')");

  const [draft] = sut.list(EVERYTHING);

  expect(draft).toMatchObject({ text: "timeless", stashedAt: undefined });
});

test.each([
  ["valid UTF-8", "68c3a96c6c6f20f09f9880", "héllo 😀", undefined],
  ["a real replacement character", "41efbfbd42", "A\uFFFDB", "41efbfbd42"],
  ["an invalid byte", "41ff42", "A\uFFFDB", "41ff42"],
  ["a truncated multi-byte sequence", "41e282", "A\uFFFD", "41e282"],
  ["an empty text", "", "", undefined],
  ["a leading byte order mark", "efbbbf41", "\uFEFFA", undefined],
])("a text stored as %s reads as SQLite reads it", (_, stored, text, storedBytes) => {
  const { sut, handle } = makeSUT({ unchecked: true });
  handle.run(`INSERT INTO drafts (text) VALUES (CAST(X'${stored}' AS TEXT))`);

  const [draft] = sut.list(EVERYTHING);

  expect(draft?.text).toBe(text);
  expect(draft?.storedBytes?.toHex()).toBe(storedBytes);
});

test.each(["UTF-16le", "UTF-16be"])("a draft in a %s database reads back exactly", (encoding) => {
  const { sut, writer } = makeSUT({ encoding });
  writer.add(newDraft("héllo 😀"));

  const [draft] = sut.list(EVERYTHING);

  expect(draft?.text).toBe("héllo 😀");
  expect(draft?.storedBytes).toBeUndefined();
});

const UNCHECKED_TABLE =
  "CREATE TABLE drafts (id INTEGER PRIMARY KEY AUTOINCREMENT, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile)";
const EVERYTHING = { kind: "all" } as const;
const REPO = "/work/app/.git";

function makeSpiedSUT(failure?: { code: string }) {
  const database = new DatabaseSpy({ failure });
  const sut = new SqliteDraftReader(database);
  trackForMemoryLeaks(sut, "SqliteDraftReader");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}

function makeSUT({ unchecked = false, encoding }: { unchecked?: boolean; encoding?: string } = {}) {
  const schema = new UserVersionSchema();
  const { handle, database } = memoryDatabase(schema, encoding);
  if (unchecked) {
    handle.run("DROP TABLE drafts");
    handle.run(UNCHECKED_TABLE);
  }
  const sut = new SqliteDraftReader(database);
  const writer = new SqliteDraftWriter(database);
  trackForMemoryLeaks(sut, "SqliteDraftReader");
  trackForMemoryLeaks(writer, "SqliteDraftWriter");
  trackForMemoryLeaks(schema, "UserVersionSchema");
  return { sut, writer, handle };
}
