import { expect, test } from "bun:test";
import { EnglishThemeNotices } from "../../../src/notices/english-theme-notices.ts";
import { KeyedOnceGuard } from "../../../src/notices/keyed-once-guard.ts";
import { NotifierSpy } from "../../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("a theme without a file is warned once, with where its file should be", () => {
  const { sut, notifier } = makeSUT();

  sut.noFile("mine", "/themes/mine.json");
  sut.noFile("mine", "/themes/mine.json");

  expect(notifier.messages).toEqual(["warning theme mine has no file /themes/mine.json, using plum"]);
});

test("a theme file's bad colour is warned once per slot, with its value", () => {
  const { sut, notifier } = makeSUT();

  sut.notColour("mine", "bar", "purple");
  sut.notColour("mine", "bar", "pink");
  sut.notColour("mine", "count", 5);

  expect(notifier.messages).toEqual([
    `warning theme mine: bar "purple" is not a colour`,
    "warning theme mine: count 5 is not a colour",
  ]);
});

test("a theme file that holds no colours is warned once", () => {
  const { sut, notifier } = makeSUT();

  sut.notTheme("mine", "/themes/mine.json");
  sut.notTheme("mine", "/themes/mine.json");

  expect(notifier.messages).toEqual([`warning theme mine: /themes/mine.json holds no "colors" object, using plum`]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const guard = new KeyedOnceGuard();
  const sut = new EnglishThemeNotices(notifier, guard);
  trackForMemoryLeaks(sut, "EnglishThemeNotices");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  trackForMemoryLeaks(guard, "KeyedOnceGuard");
  return { sut, notifier };
}
