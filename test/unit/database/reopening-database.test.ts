import { expect, test } from "bun:test";
import { ReopeningDatabase } from "../../../src/database/reopening-database.ts";
import { DatabaseOpenerSpy } from "../../helpers/database-opener-spy.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { FileIdentityStub } from "../../helpers/file-identity-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const VNODE = { code: "SQLITE_IOERR_VNODE" };

test("constructing it does not open the database", () => {
  const { opener } = makeSUT(new DatabaseSpy());

  expect(opener.opened).toBe(0);
});

test("the first call opens the database", () => {
  const database = new DatabaseSpy();
  const { sut, opener } = makeSUT(database);

  sut.run("select 1");

  expect(opener.opened).toBe(1);
  expect(database.messages).toEqual(["select 1"]);
});

test("calls pass through", () => {
  const database = new DatabaseSpy({ answers: { "select rows": [{ value: 1 }] }, dataVersion: 42 });
  const { sut } = makeSUT(database);

  sut.run("insert");
  const rows = sut.all("select rows");
  const result = sut.inTransaction(() => "worked");
  const version = sut.dataVersion();
  sut.close();

  expect(rows).toEqual([{ value: 1 }]);
  expect(result).toBe("worked");
  expect(version).toBe(42);
  expect(database.messages).toEqual(["insert", "select rows", "begin", "end", "dataVersion", "close"]);
});

test("after a vnode error it closes, reopens and repeats the call once", () => {
  const broken = new DatabaseSpy({ failure: VNODE });
  const fresh = new DatabaseSpy();
  const { sut, opener } = makeSUT(broken, fresh);

  sut.run("insert");

  expect(opener.opened).toBe(2);
  expect(broken.messages).toEqual(["insert", "close"]);
  expect(fresh.messages).toEqual(["insert"]);
});

test("a second failure is thrown", () => {
  const { sut, opener } = makeSUT(new DatabaseSpy({ failure: VNODE }), new DatabaseSpy({ failure: VNODE }));

  expect(() => sut.run("insert")).toThrow("database failed");
  expect(opener.opened).toBe(2);
});

test("an error that is not a vnode error is thrown at once", () => {
  const { sut, opener } = makeSUT(new DatabaseSpy({ failure: { code: "SQLITE_BUSY" } }), new DatabaseSpy());

  expect(() => sut.run("insert")).toThrow("database failed");
  expect(opener.opened).toBe(1);
});

test("a stash file that changed identity is closed and reopened before the call", () => {
  const stale = new DatabaseSpy();
  const fresh = new DatabaseSpy();
  const { sut, opener, file } = makeSUT(stale, fresh);
  sut.run("first");
  file.identity = "2:2";

  sut.run("second");

  expect(opener.opened).toBe(2);
  expect(stale.messages).toEqual(["first", "close"]);
  expect(fresh.messages).toEqual(["second"]);
});

test("a transaction keeps its handle when the stash file changes identity inside it", () => {
  const first = new DatabaseSpy();
  const second = new DatabaseSpy();
  const { sut, opener, file } = makeSUT(first, second);

  sut.inTransaction(() => {
    sut.run("insert");
    file.identity = "2:2";
    sut.run("update");
    sut.all("select rows");
    sut.dataVersion();
  });

  expect(opener.opened).toBe(1);
  expect(first.messages).toEqual(["begin", "insert", "update", "select rows", "dataVersion", "end"]);
});

test("a vnode error inside a transaction reruns the whole transaction on a new handle", () => {
  const broken = new DatabaseSpy({ failure: VNODE, failOn: "insert" });
  const fresh = new DatabaseSpy();
  const { sut } = makeSUT(broken, fresh);

  sut.inTransaction(() => sut.run("insert"));

  expect(broken.messages).toEqual(["begin", "insert", "end", "close"]);
  expect(fresh.messages).toEqual(["begin", "insert", "end"]);
});

function makeSUT(...databases: DatabaseSpy[]) {
  const opener = new DatabaseOpenerSpy(...databases);
  const file = new FileIdentityStub("1:1");
  const sut = new ReopeningDatabase(opener, file);
  trackForMemoryLeaks(sut, "ReopeningDatabase");
  trackForMemoryLeaks(opener, "DatabaseOpenerSpy");
  trackForMemoryLeaks(file, "FileIdentityStub");
  databases.forEach((database) => trackForMemoryLeaks(database, "DatabaseSpy"));
  return { sut, opener, file };
}
