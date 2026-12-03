import { expect, test } from "bun:test";
import { HeldNotifier } from "../../../src/notices/held-notifier.ts";
import { NotifierSpy } from "../../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("a notice told before the release is held back", () => {
  const { sut, notifier } = makeSUT();

  sut.warning("early");

  expect(notifier.messages).toEqual([]);
});

test("the release tells the held notices in the order they came", () => {
  const { sut, notifier } = makeSUT();
  sut.warning("first");
  sut.info("second");

  sut.release();

  expect(notifier.messages).toEqual(["warning first", "info second"]);
});

test("a notice told after the release passes at once", () => {
  const { sut, notifier } = makeSUT();
  sut.release();

  sut.info("late");

  expect(notifier.messages).toEqual(["info late"]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const sut = new HeldNotifier(notifier);
  trackForMemoryLeaks(sut, "HeldNotifier");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  return { sut, notifier };
}
