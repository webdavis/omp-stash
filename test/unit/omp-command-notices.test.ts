import { expect, test } from "bun:test";
import { OmpCommandNotices } from "../../src/omp-command-notices.ts";
import { OmpNotifySpy } from "../helpers/omp-notify-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("auto-restore on is told as info", () => {
  const { sut, omp } = makeSUT();

  sut.autoRestore(true);

  expect(omp.messages).toEqual([`info omp-stash: ✓ auto-restore on`]);
});

test("auto-restore off is told as info", () => {
  const { sut, omp } = makeSUT();

  sut.autoRestore(false);

  expect(omp.messages).toEqual([`info omp-stash: auto-restore off`]);
});

test("the summary names the count, scope, auto-restore and database", () => {
  const { sut, omp } = makeSUT();

  sut.summary({
    count: 3,
    scope: "path",
    autoRestore: false,
    databasePath: "/Users/me/.local/share/omp-stash/stash.db",
  });

  expect(omp.messages).toEqual([
    `info omp-stash: 3 stashed (path), auto-restore off, database /Users/me/.local/share/omp-stash/stash.db`,
  ]);
});

test("the usage is told as info", () => {
  const { sut, omp } = makeSUT();

  sut.usage();

  expect(omp.messages).toEqual([`info omp-stash: usage: /stash [auto]`]);
});

function makeSUT() {
  const omp = new OmpNotifySpy();
  const sut = new OmpCommandNotices(omp.context);
  trackForMemoryLeaks(sut, "OmpCommandNotices");
  trackForMemoryLeaks(omp, "OmpNotifySpy");
  return { sut, omp };
}
