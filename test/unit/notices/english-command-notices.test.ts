import { expect, test } from "bun:test";
import { EnglishCommandNotices } from "../../../src/notices/english-command-notices.ts";
import { NotifierSpy } from "../../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notifier } = makeSUT();

  expect(notifier.messages).toEqual([]);
});

test("auto-restore on is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.autoRestore(true);

  expect(notifier.messages).toEqual([`info ✓ auto-restore on`]);
});

test("auto-restore off is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.autoRestore(false);

  expect(notifier.messages).toEqual([`info auto-restore off`]);
});

test("the summary names the count, scope, auto-restore and database", () => {
  const { sut, notifier } = makeSUT();

  sut.summary({
    count: 3,
    scope: "path",
    autoRestore: false,
    databasePath: "/Users/me/.local/share/omp-stash/stash.db",
  });

  expect(notifier.messages).toEqual([
    `info 3 stashed (path), auto-restore off, database /Users/me/.local/share/omp-stash/stash.db`,
  ]);
});

test("the usage is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.usage();

  expect(notifier.messages).toEqual([`info usage: /stash [auto]`]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const sut = new EnglishCommandNotices(notifier);
  trackForMemoryLeaks(sut, "EnglishCommandNotices");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  return { sut, notifier };
}
