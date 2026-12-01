import { expect, test } from "bun:test";
import { KeyedOnceGuard } from "../../src/keyed-once-guard.ts";
import { WarnOnceStashNotices } from "../../src/warn-once-stash-notices.ts";
import { StashNoticesSpy } from "../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notices } = makeSUT();

  expect(notices.messages).toEqual([]);
});

test("nothing stashed passes every time", () => {
  const { sut, notices } = makeSUT();

  sut.nothingStashed();
  sut.nothingStashed();

  expect(notices.messages).toEqual(["nothingStashed", "nothingStashed"]);
});

test("refusals pass every time", () => {
  const { sut, notices } = makeSUT();

  sut.refused("chip");
  sut.refused("chip");

  expect(notices.messages).toEqual(["refused chip", "refused chip"]);
});

test("a failure passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.failed("locked");
  sut.failed("locked");

  expect(notices.messages).toEqual(["failed locked"]);
});

test("a different failure still passes", () => {
  const { sut, notices } = makeSUT();

  sut.failed("locked");
  sut.failed("read-only");

  expect(notices.messages).toEqual(["failed locked", "failed read-only"]);
});

test("a failed remove passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.notRemoved("locked");
  sut.notRemoved("locked");
  sut.notRemoved("read-only");

  expect(notices.messages).toEqual(["notRemoved locked", "notRemoved read-only"]);
});

test("a failed delete passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.notDeleted("locked");
  sut.notDeleted("locked");
  sut.notDeleted("read-only");

  expect(notices.messages).toEqual(["notDeleted locked", "notDeleted read-only"]);
});

test("an unreadable stash passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.unreadable("locked");
  sut.unreadable("locked");
  sut.unreadable("read-only");

  expect(notices.messages).toEqual(["unreadable locked", "unreadable read-only"]);
});

function makeSUT() {
  const notices = new StashNoticesSpy();
  const sut = new WarnOnceStashNotices(notices, new KeyedOnceGuard());
  trackForMemoryLeaks(sut, "WarnOnceStashNotices");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, notices };
}
