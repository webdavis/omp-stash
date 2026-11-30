import { Database as BunHandle } from "bun:sqlite";
import { expect, test } from "bun:test";
import { BunDatabase } from "../../src/bun-database.ts";
import type { Database } from "../../src/database.ts";
import type { NewDraft, Origin } from "../../src/draft.ts";
import { SqliteDraftStore } from "../../src/sqlite-draft-store.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT();

  expect(database.messages).toEqual([]);
});

test("add returns the new id", () => {
  const { sut } = makeSUT();

  const first = sut.add(draftOf("one"));
  const second = sut.add(draftOf("two"));

  expect(first).toEqual({ stashed: 1 });
  expect(second).toEqual({ stashed: 2 });
});

test("a stored draft reads back with its text and origin", () => {
  const { sut } = makeSUT();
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
  sut.add(draftOf("half a thought", origin));

  const drafts = sut.list(EVERYTHING);

  expect(drafts).toMatchObject([{ id: 1, text: "half a thought", origin }]);
});

test("the database fills in the time", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("timed"));

  const [draft] = sut.list(EVERYTHING);

  expect(Math.abs(Date.now() - (draft?.stashedAt?.getTime() ?? 0))).toBeLessThan(60_000);
});

test("list is newest first by id", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("first"));
  sut.add(draftOf("second"));
  sut.add(draftOf("third"));

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["third", "second", "first"]);
});

test("list under path returns that path's drafts only", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("here", { path: "/work/a" }));
  sut.add(draftOf("there", { path: "/work/b" }));

  const texts = sut.list({ kind: "path", path: "/work/a" }).map((draft) => draft.text);

  expect(texts).toEqual(["here"]);
});

test("list under all returns every draft", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("here", { path: "/work/a" }));
  sut.add(draftOf("there", { path: "/work/b" }));
  sut.add(draftOf("nowhere"));

  const texts = sut.list(EVERYTHING).map((draft) => draft.text);

  expect(texts).toEqual(["nowhere", "there", "here"]);
});

test("a draft with no path shows under all and not under path", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("lost"));

  const underPath = sut.list({ kind: "path", path: "/work/a" });
  const underAll = sut.list(EVERYTHING);

  expect(underPath).toEqual([]);
  expect(underAll).toHaveLength(1);
});

test("list under project matches the project root", () => {
  const { sut } = makeSUT();
  const inApp = { root: "/work/app", name: "app" };
  sut.add(draftOf("in app", { path: "/work/app/src", project: inApp }));
  sut.add(draftOf("in lib", { path: "/work/lib", project: { root: "/work/lib", name: "lib" } }));

  const texts = sut.list({ kind: "project", key: "/work/app" }).map((draft) => draft.text);

  expect(texts).toEqual(["in app"]);
});

test("list under project matches the path when there is no project root", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("no project", { path: "/scratch" }));
  sut.add(draftOf("other", { path: "/elsewhere" }));

  const texts = sut.list({ kind: "project", key: "/scratch" }).map((draft) => draft.text);

  expect(texts).toEqual(["no project"]);
});

test("list stops at the limit", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("first"));
  sut.add(draftOf("second"));
  sut.add(draftOf("third"));

  const texts = sut.list(EVERYTHING, 2).map((draft) => draft.text);

  expect(texts).toEqual(["third", "second"]);
});

test("count matches what list would return", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("here", { path: "/work/a" }));
  sut.add(draftOf("there", { path: "/work/a" }));
  sut.add(draftOf("elsewhere", { path: "/work/b" }));
  const filter = { kind: "path", path: "/work/a" } as const;

  const count = sut.count(filter);

  expect(count).toBe(sut.list(filter).length);
  expect(count).toBe(2);
});

test("remove deletes the rows", () => {
  const { sut } = makeSUT();
  sut.add(draftOf("one"));
  sut.add(draftOf("two"));
  sut.add(draftOf("three"));

  const result = sut.remove([1, 3]);

  expect(result).toEqual({ removed: 2 });
  expect(sut.list(EVERYTHING).map((draft) => draft.text)).toEqual(["two"]);
});

test("an empty optional column reads as absent", () => {
  const { sut, handle } = makeSUT();
  handle.run("INSERT INTO drafts (text, path, branch, session) VALUES ('bare', '', '', NULL)");

  const [draft] = sut.list(EVERYTHING);

  expect(draft?.origin).toEqual({});
});

test("a project with no stored name takes its folder's name", () => {
  const { sut, handle } = makeSUT();
  handle.run("INSERT INTO drafts (text, project_root) VALUES ('named', '/work/app')");

  const [draft] = sut.list(EVERYTHING);

  expect(draft?.origin.project).toEqual({ root: "/work/app", name: "app" });
});

test("a row the store cannot read is skipped and the others show", () => {
  const { sut, handle } = makeSUT({ unchecked: true });
  handle.run("INSERT INTO drafts (text) VALUES (NULL)");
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

test("add over the cap is reported rejected", () => {
  const { sut } = makeSUT();

  const result = sut.add(draftOf("x".repeat(1_000_001)));

  expect(result).toEqual({ failed: "rejected" });
});

test("add on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_BUSY" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "locked" });
});

test("add on a read-only database is reported read-only", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_READONLY" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "read-only" });
});

test("any other failure is reported unavailable", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_IOERR_VNODE" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "unavailable" });
});

test("remove on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_LOCKED" });

  const result = sut.remove([1]);

  expect(result).toEqual({ failed: "locked" });
});

test("the change marker is the database's data version", () => {
  const { sut } = makeSpiedSUT();

  const marker = sut.changeMarker();

  expect(marker).toBe(42);
});

const UNCHECKED_TABLE =
  "CREATE TABLE drafts (id INTEGER PRIMARY KEY AUTOINCREMENT, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile)";
const EVERYTHING = { kind: "all" } as const;

class DatabaseSpy implements Database {
  readonly messages: string[] = [];

  constructor(private readonly failure: { code: string } | undefined) {}

  run(sql: string): void {
    this.messages.push(sql);
    this.failIfAsked();
  }

  all<Row>(sql: string): Row[] {
    this.messages.push(sql);
    this.failIfAsked();
    return [{ id: 1 }] as Row[];
  }

  inTransaction<Result>(work: () => Result): Result {
    return work();
  }

  dataVersion(): number {
    this.messages.push("dataVersion");
    this.failIfAsked();
    return 42;
  }

  close(): void {
    this.messages.push("close");
  }

  private failIfAsked(): void {
    if (this.failure) throw Object.assign(new Error("database failed"), { code: this.failure.code });
  }
}

function makeSUT({ unchecked = false }: { unchecked?: boolean } = {}) {
  const handle = new BunHandle(":memory:");
  const database = new BunDatabase(handle);
  const schema = new UserVersionSchema();
  schema.ensure(database);
  if (unchecked) {
    handle.run("DROP TABLE drafts");
    handle.run(UNCHECKED_TABLE);
  }
  const sut = new SqliteDraftStore(database);
  trackForMemoryLeaks(sut, "SqliteDraftStore");
  trackForMemoryLeaks(handle, "BunHandle");
  trackForMemoryLeaks(database, "BunDatabase");
  trackForMemoryLeaks(schema, "UserVersionSchema");
  return { sut, handle, database };
}

function makeSpiedSUT(failure?: { code: string }) {
  const database = new DatabaseSpy(failure);
  const sut = new SqliteDraftStore(database);
  trackForMemoryLeaks(sut, "SqliteDraftStore");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}

function draftOf(text: string, origin: Origin = {}): NewDraft {
  return { text, origin };
}
