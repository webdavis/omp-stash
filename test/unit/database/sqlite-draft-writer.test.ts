import { expect, test } from "bun:test";
import { SqliteDraftReader } from "../../../src/database/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "../../../src/database/sqlite-draft-writer.ts";
import { UserVersionSchema } from "../../../src/database/user-version-schema.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { draft, newDraft } from "../../helpers/drafts.ts";
import { memoryDatabase } from "../../helpers/memory-database.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT();

  expect(database.messages).toEqual([]);
});

test("add returns the new id", () => {
  const { sut } = makeSUT();

  const first = sut.add(newDraft("one"));
  const second = sut.add(newDraft("two"));

  expect(first).toEqual({ stashed: 1 });
  expect(second).toEqual({ stashed: 2 });
});

test("remove deletes the rows", () => {
  const { sut, handle } = makeSUT();
  sut.add(newDraft("one"));
  sut.add(newDraft("two"));
  sut.add(newDraft("three"));

  const result = sut.remove([draft(1, "one"), draft(3, "three")]);

  expect(result).toEqual({ removed: 2 });
  expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "two" }]);
});

test("remove leaves a row whose text changed after it was read", () => {
  const { sut, handle } = makeSUT();
  sut.add(newDraft("one"));
  sut.add(newDraft("two"));
  handle.run("UPDATE drafts SET text = 'two, edited elsewhere' WHERE id = 2");

  const result = sut.remove([draft(1, "one"), draft(2, "two")]);

  expect(result).toEqual({ removed: 1 });
  expect(handle.query("SELECT id, text FROM drafts").all()).toEqual([{ id: 2, text: "two, edited elsewhere" }]);
});

test("remove deletes a row whose stored text is not valid UTF-8", () => {
  const { sut, handle, reader } = makeSUT();
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41FF42' AS TEXT))");
  const drafts = reader.list({ kind: "all" });

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 1 });
  expect(handle.query("SELECT id FROM drafts").all()).toEqual([]);
});

test("remove deletes a row whose stored text holds a real replacement character", () => {
  const { sut, handle, reader } = makeSUT();
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41EFBFBD42' AS TEXT))");
  const drafts = reader.list({ kind: "all" });

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 1 });
  expect(handle.query("SELECT id FROM drafts").all()).toEqual([]);
});

test("remove leaves a row whose real replacement character was changed to an invalid byte after it was read", () => {
  const { sut, handle, reader } = makeSUT();
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41EFBFBD42' AS TEXT))");
  const drafts = reader.list({ kind: "all" });
  handle.run("UPDATE drafts SET text = CAST(X'41FF42' AS TEXT)");

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 0 });
  expect(handle.query("SELECT hex(text) AS bytes FROM drafts").all()).toEqual([{ bytes: "41FF42" }]);
});

test("remove leaves a row whose invalid byte was changed to a real replacement character after it was read", () => {
  const { sut, handle, reader } = makeSUT();
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41FF42' AS TEXT))");
  const drafts = reader.list({ kind: "all" });
  handle.run("UPDATE drafts SET text = CAST(X'41EFBFBD42' AS TEXT)");

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 0 });
  expect(handle.query("SELECT hex(text) AS bytes FROM drafts").all()).toEqual([{ bytes: "41EFBFBD42" }]);
});

test("remove leaves a row that was rewritten as a blob with the same bytes after it was read", () => {
  const { sut, handle, reader } = makeSUT({ unchecked: true });
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41FF42' AS TEXT))");
  const drafts = reader.list({ kind: "all" });
  handle.run("UPDATE drafts SET text = CAST(text AS BLOB)");

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 0 });
  expect(handle.query("SELECT typeof(text) AS kind, hex(text) AS bytes FROM drafts").all()).toEqual([
    { kind: "blob", bytes: "41FF42" },
  ]);
});

test.each(["UTF-16le", "UTF-16be"])(
  "remove deletes a draft read from a %s database and leaves the others",
  (encoding) => {
    const { sut, handle, reader } = makeSUT({ encoding });
    sut.add(newDraft("other"));
    sut.add(newDraft("héllo 😀"));
    const drafts = reader.list({ kind: "all" }, 1);

    const result = sut.remove(drafts);

    expect(result).toEqual({ removed: 1 });
    expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "other" }]);
  },
);

test.each(["UTF-16le", "UTF-16be"])(
  "remove leaves a row of a %s database whose text changed after it was read",
  (encoding) => {
    const { sut, handle, reader } = makeSUT({ encoding });
    sut.add(newDraft("héllo 😀"));
    const drafts = reader.list({ kind: "all" });
    handle.run("UPDATE drafts SET text = 'héllo 😀, edited elsewhere'");

    const result = sut.remove(drafts);

    expect(result).toEqual({ removed: 0 });
    expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "héllo 😀, edited elsewhere" }]);
  },
);

test.each([
  ["UTF-16le", "410000D8"],
  ["UTF-16be", "0041D800"],
])("remove deletes a row of a %s database whose stored text is not valid UTF-16", (encoding, stored) => {
  const { sut, handle, reader } = makeSUT({ encoding });
  handle.run(`INSERT INTO drafts (text) VALUES (CAST(X'${stored}' AS TEXT))`);
  const drafts = reader.list({ kind: "all" });

  const result = sut.remove(drafts);

  expect(result).toEqual({ removed: 1 });
  expect(handle.query("SELECT id FROM drafts").all()).toEqual([]);
});

test("update changes a draft's text", () => {
  const { sut, handle } = makeSUT();
  sut.add(newDraft("one"));
  sut.add(newDraft("two"));

  const result = sut.update(draft(2, "two"), "two, edited");

  expect(result).toEqual({ updated: 1 });
  expect(handle.query("SELECT id, text FROM drafts").all()).toEqual([
    { id: 1, text: "one" },
    { id: 2, text: "two, edited" },
  ]);
});

test("update leaves a row whose text changed after it was read", () => {
  const { sut, handle } = makeSUT();
  sut.add(newDraft("one"));
  handle.run("UPDATE drafts SET text = 'one, edited elsewhere'");

  const result = sut.update(draft(1, "one"), "one, edited here");

  expect(result).toEqual({ updated: 0 });
  expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "one, edited elsewhere" }]);
});

test("update changes a row whose stored text is not valid UTF-8", () => {
  const { sut, handle, reader } = makeSUT();
  handle.run("INSERT INTO drafts (text) VALUES (CAST(X'41FF42' AS TEXT))");
  const [stored] = reader.list({ kind: "all" });

  const result = sut.update(stored, "fixed");

  expect(result).toEqual({ updated: 1 });
  expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "fixed" }]);
});

test("add over the cap is reported rejected", () => {
  const { sut } = makeSUT();

  const result = sut.add(newDraft("x".repeat(1_000_001)));

  expect(result).toEqual({ failed: "rejected" });
});

test("add of a text with a NUL character is reported rejected and stores nothing", () => {
  const { sut, handle } = makeSUT();

  const result = sut.add(newDraft("dr\0aft"));

  expect(result).toEqual({ failed: "rejected" });
  expect(handle.query("SELECT id FROM drafts").all()).toEqual([]);
});

test("add on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_BUSY" });

  const result = sut.add(newDraft("waiting"));

  expect(result).toEqual({ failed: "locked" });
});

test("add on a read-only database is reported read-only", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_READONLY" });

  const result = sut.add(newDraft("waiting"));

  expect(result).toEqual({ failed: "read-only" });
});

test("any other failure is reported unavailable", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_IOERR_VNODE" });

  const result = sut.add(newDraft("waiting"));

  expect(result).toEqual({ failed: "unavailable" });
});

test("remove on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_LOCKED" });

  const result = sut.remove([draft(1, "one")]);

  expect(result).toEqual({ failed: "locked" });
});

test("update on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_BUSY" });

  const result = sut.update(draft(1, "one"), "two");

  expect(result).toEqual({ failed: "locked" });
});

function makeSpiedSUT(failure?: { code: string }) {
  const database = new DatabaseSpy({ failure });
  const sut = new SqliteDraftWriter(database);
  trackForMemoryLeaks(sut, "SqliteDraftWriter");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}

const UNCHECKED_TABLE =
  "CREATE TABLE drafts (id INTEGER PRIMARY KEY AUTOINCREMENT, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile)";

function makeSUT({ unchecked = false, encoding }: { unchecked?: boolean; encoding?: string } = {}) {
  const schema = new UserVersionSchema();
  const { handle, database } = memoryDatabase(schema, encoding);
  if (unchecked) {
    handle.run("DROP TABLE drafts");
    handle.run(UNCHECKED_TABLE);
  }
  const sut = new SqliteDraftWriter(database);
  const reader = new SqliteDraftReader(database);
  trackForMemoryLeaks(sut, "SqliteDraftWriter");
  trackForMemoryLeaks(reader, "SqliteDraftReader");
  trackForMemoryLeaks(schema, "UserVersionSchema");
  return { sut, handle, reader };
}
