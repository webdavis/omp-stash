import { expect, test } from "bun:test";
import { OmpNotifier } from "../../../src/notices/omp-notifier.ts";
import { OmpNotifySpy } from "../../helpers/omp-notify-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("an info notice is told under the extension's name", () => {
  const { sut, omp } = makeSUT();

  sut.info("nothing stashed");

  expect(omp.messages).toEqual(["info omp-stash: nothing stashed"]);
});

test("a warning is told under the extension's name", () => {
  const { sut, omp } = makeSUT();

  sut.warning("the database is locked");

  expect(omp.messages).toEqual(["warning omp-stash: the database is locked"]);
});

function makeSUT() {
  const omp = new OmpNotifySpy();
  const sut = new OmpNotifier(omp.context);
  trackForMemoryLeaks(sut, "OmpNotifier");
  trackForMemoryLeaks(omp, "OmpNotifySpy");
  return { sut, omp };
}
