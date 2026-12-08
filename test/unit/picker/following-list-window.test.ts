import { expect, test } from "bun:test";
import { FollowingListWindow } from "../../../src/picker/following-list-window.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("a list that fits shows from its first row", () => {
  const { sut } = makeSUT();

  expect(sut.topFor(4, 4, 5, 10)).toBe(0);
});

test("the window stays put while the chosen row is in view", () => {
  const { sut } = makeSUT();

  const tops = [0, 1, 2].map((row) => sut.topFor(row, row, 10, 3));

  expect(tops).toEqual([0, 0, 0]);
});

test("choosing a row below the window scrolls only as far as that row", () => {
  const { sut } = makeSUT();

  const tops = [3, 4].map((row) => sut.topFor(row, row, 10, 3));

  expect(tops).toEqual([1, 2]);
});

test("choosing a row above the window scrolls back only as far as that row", () => {
  const { sut } = makeSUT();
  sut.topFor(5, 5, 10, 3);

  const top = sut.topFor(2, 2, 10, 3);

  expect(top).toBe(2);
});

test("a chosen draft that takes two rows keeps both in view", () => {
  const { sut } = makeSUT();

  expect(sut.topFor(3, 4, 10, 3)).toBe(2);
});

test("a list that shrinks pulls the window back so it stays full", () => {
  const { sut } = makeSUT();
  sut.topFor(9, 9, 10, 3);

  const top = sut.topFor(4, 4, 6, 3);

  expect(top).toBe(3);
});

function makeSUT() {
  const sut = new FollowingListWindow();
  trackForMemoryLeaks(sut, "FollowingListWindow");
  return { sut };
}
