import { expect, test } from "bun:test";
import { EnglishStashNotices } from "../../../src/notices/english-stash-notices.ts";
import { KeyedOnceGuard } from "../../../src/notices/keyed-once-guard.ts";
import { NotifierSpy } from "../../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notifier } = makeSUT();

  expect(notifier.messages).toEqual([]);
});

test("nothing stashed is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.nothingStashed();

  expect(notifier.messages).toEqual([`info nothing stashed`]);
});

test("nothing to stash is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.nothingToStash();

  expect(notifier.messages).toEqual([`info nothing to stash`]);
});

test("a draft that changed or was removed in the stash is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.draftNotRemovedAsSeen();

  expect(notifier.messages).toEqual([`info the draft changed or was removed in the stash since you saw it`]);
});

test("an empty draft that is not saved is told as info", () => {
  const { sut, notifier } = makeSUT();

  sut.emptyDraft();

  expect(notifier.messages).toEqual([`info an empty draft is not saved`]);
});

test("no editor to open is warned with the variables that set one", () => {
  const { sut, notifier } = makeSUT();

  sut.noEditor();

  expect(notifier.messages).toEqual([`warning no editor is set. Set $VISUAL or $EDITOR`]);
});

test("copied drafts are counted", () => {
  const { sut, notifier } = makeSUT();

  sut.copied(1);
  sut.copied(2);

  expect(notifier.messages).toEqual(["info copied 1 draft", "info copied 2 drafts"]);
});

test("a refused chip is warned", () => {
  const { sut, notifier } = makeSUT();

  sut.refused("chip");

  expect(notifier.messages).toEqual([
    `warning couldn't stash: the prompt holds a pasted chip. ctrl+shift+v pastes plain text`,
  ]);
});

test("a refused long prompt is warned", () => {
  const { sut, notifier } = makeSUT();

  sut.refused("too long");

  expect(notifier.messages).toEqual([`warning couldn't stash: the prompt is over 1,000,000 characters`]);
});

test("a locked database is warned on stash", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("locked");

  expect(notifier.messages).toEqual([`warning couldn't stash: the database is locked`]);
});

test("a read-only database is warned on stash", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("read-only");

  expect(notifier.messages).toEqual([`warning couldn't stash: the database is read only`]);
});

test("a rejected draft is warned on stash", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("rejected");

  expect(notifier.messages).toEqual([`warning couldn't stash: the database rejected the draft`]);
});

test("an unavailable database is warned on stash", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("unavailable");

  expect(notifier.messages).toEqual([`warning couldn't stash: the database is unavailable`]);
});

test("a draft not removed after restoring is warned with the reason", () => {
  const { sut, notifier } = makeSUT();

  sut.notRemoved("locked");

  expect(notifier.messages).toEqual([`warning restored, but couldn't remove the draft: the database is locked`]);
});

test("a read-only reason is worded read only when a draft is not removed", () => {
  const { sut, notifier } = makeSUT();

  sut.notRemoved("read-only");

  expect(notifier.messages).toEqual([`warning restored, but couldn't remove the draft: the database is read only`]);
});

test("drafts not deleted are warned with the reason", () => {
  const { sut, notifier } = makeSUT();

  sut.notDeleted("locked");

  expect(notifier.messages).toEqual([`warning couldn't delete the drafts: the database is locked`]);
});

test("a stash that cannot be read is warned with the reason", () => {
  const { sut, notifier } = makeSUT();

  sut.unreadable("locked");

  expect(notifier.messages).toEqual([`warning couldn't read the stash: the database is locked`]);
});

test("a draft the database refused to remove is warned in the same words as a refused stash", () => {
  const { sut, notifier } = makeSUT();

  sut.notRemoved("rejected");

  expect(notifier.messages).toEqual([
    `warning restored, but couldn't remove the draft: the database rejected the draft`,
  ]);
});

test("nothing stashed shows every time", () => {
  const { sut, notifier } = makeSUT();

  sut.nothingStashed();
  sut.nothingStashed();

  expect(notifier.messages).toEqual([`info nothing stashed`, `info nothing stashed`]);
});

test("refusals show every time", () => {
  const { sut, notifier } = makeSUT();

  sut.refused("too long");
  sut.refused("too long");

  expect(notifier.messages).toEqual([
    `warning couldn't stash: the prompt is over 1,000,000 characters`,
    `warning couldn't stash: the prompt is over 1,000,000 characters`,
  ]);
});

test("a failed stash shows once per reason", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("locked");
  sut.failed("locked");
  sut.failed("read-only");

  expect(notifier.messages).toEqual([
    `warning couldn't stash: the database is locked`,
    `warning couldn't stash: the database is read only`,
  ]);
});

test("a failed remove shows once per reason", () => {
  const { sut, notifier } = makeSUT();

  sut.notRemoved("locked");
  sut.notRemoved("locked");
  sut.notRemoved("read-only");

  expect(notifier.messages).toEqual([
    `warning restored, but couldn't remove the draft: the database is locked`,
    `warning restored, but couldn't remove the draft: the database is read only`,
  ]);
});

test("a failed delete shows once per reason", () => {
  const { sut, notifier } = makeSUT();

  sut.notDeleted("locked");
  sut.notDeleted("locked");
  sut.notDeleted("read-only");

  expect(notifier.messages).toEqual([
    `warning couldn't delete the drafts: the database is locked`,
    `warning couldn't delete the drafts: the database is read only`,
  ]);
});

test("an unreadable stash shows once per reason", () => {
  const { sut, notifier } = makeSUT();

  sut.unreadable("locked");
  sut.unreadable("locked");
  sut.unreadable("read-only");

  expect(notifier.messages).toEqual([
    `warning couldn't read the stash: the database is locked`,
    `warning couldn't read the stash: the database is read only`,
  ]);
});

test("one reason shows once for each kind of failure", () => {
  const { sut, notifier } = makeSUT();

  sut.failed("locked");
  sut.notDeleted("locked");
  sut.unreadable("locked");
  sut.notRemoved("locked");

  expect(notifier.messages).toEqual([
    `warning couldn't stash: the database is locked`,
    `warning couldn't delete the drafts: the database is locked`,
    `warning couldn't read the stash: the database is locked`,
    `warning restored, but couldn't remove the draft: the database is locked`,
  ]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const guard = new KeyedOnceGuard();
  const sut = new EnglishStashNotices(notifier, 1_000_000, guard);
  trackForMemoryLeaks(sut, "EnglishStashNotices");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  trackForMemoryLeaks(guard, "KeyedOnceGuard");
  return { sut, notifier };
}
