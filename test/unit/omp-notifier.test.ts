import { expect, test } from "bun:test";
import { OmpNotifier } from "../../src/omp-notifier.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("nothing stashed is told as info", () => {
  const { sut, omp } = makeSUT();

  sut.nothingStashed();

  expect(omp.messages).toEqual([`info omp-stash: nothing stashed`]);
});

test("a refused chip is warned", () => {
  const { sut, omp } = makeSUT();

  sut.refused("chip");

  expect(omp.messages).toEqual([
    `warning omp-stash: couldn't stash: the prompt holds a pasted chip. ctrl+shift+v pastes plain text`,
  ]);
});

test("a refused long prompt is warned", () => {
  const { sut, omp } = makeSUT();

  sut.refused("too long");

  expect(omp.messages).toEqual([`warning omp-stash: couldn't stash: the prompt is over 1,000,000 characters`]);
});

test("a locked database is warned on stash", () => {
  const { sut, omp } = makeSUT();

  sut.failed("locked");

  expect(omp.messages).toEqual([`warning omp-stash: couldn't stash: the database is locked`]);
});

test("a read-only database is warned on stash", () => {
  const { sut, omp } = makeSUT();

  sut.failed("read-only");

  expect(omp.messages).toEqual([`warning omp-stash: couldn't stash: the database is read only`]);
});

test("a rejected draft is warned on stash", () => {
  const { sut, omp } = makeSUT();

  sut.failed("rejected");

  expect(omp.messages).toEqual([`warning omp-stash: couldn't stash: the database rejected the draft`]);
});

test("an unavailable database is warned on stash", () => {
  const { sut, omp } = makeSUT();

  sut.failed("unavailable");

  expect(omp.messages).toEqual([`warning omp-stash: couldn't stash: the database is unavailable`]);
});

test("a draft not removed after restoring is warned with the reason", () => {
  const { sut, omp } = makeSUT();

  sut.notRemoved("locked");

  expect(omp.messages).toEqual([`warning omp-stash: restored, but couldn't remove the draft: the database is locked`]);
});

test("a read-only reason is worded read only when a draft is not removed", () => {
  const { sut, omp } = makeSUT();

  sut.notRemoved("read-only");

  expect(omp.messages).toEqual([
    `warning omp-stash: restored, but couldn't remove the draft: the database is read only`,
  ]);
});

test("a newer database is warned", () => {
  const { sut, omp } = makeSUT();

  sut.databaseNewer();

  expect(omp.messages).toEqual([`warning omp-stash: the database is from a newer version, so it is read only`]);
});

test("a rejected setting is warned with its value and the one used", () => {
  const { sut, omp } = makeSUT();

  sut.settingRejected("view", "grid", "list");

  expect(omp.messages).toEqual([`warning omp-stash: view "grid" is not allowed, using list`]);
});

test("unreadable settings are warned", () => {
  const { sut, omp } = makeSUT();

  sut.settingsUnreadable();

  expect(omp.messages).toEqual([`warning omp-stash: couldn't read the settings, using the defaults`]);
});

test("a taken key is warned with its holder", () => {
  const { sut, omp } = makeSUT();

  sut.keyTaken("alt+s", "omp app.clear");

  expect(omp.messages).toEqual([`warning omp-stash: alt+s is already used by omp app.clear, so it will not stash`]);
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

class OmpSpy {
  readonly messages: string[] = [];

  context = () => ({
    ui: {
      notify: (message: string, type?: "info" | "warning" | "error"): void => {
        this.messages.push(`${type} ${message}`);
      },
    },
  });
}

function makeSUT() {
  const omp = new OmpSpy();
  const sut = new OmpNotifier(omp.context);
  trackForMemoryLeaks(sut, "OmpNotifier");
  trackForMemoryLeaks(omp, "OmpSpy");
  return { sut, omp };
}
