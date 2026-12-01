import { expect, test } from "bun:test";
import { HeldNotifier } from "../../src/held-notifier.ts";
import { NotifierSpy } from "../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("a notice told before the release is held back", () => {
  const { sut, notifier } = makeSUT();

  sut.warning("early");

  expect(notifier.messages).toEqual([]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const sut = new HeldNotifier(notifier);
  trackForMemoryLeaks(sut, "HeldNotifier");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  return { sut, notifier };
}
