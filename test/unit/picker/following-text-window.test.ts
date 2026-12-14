import { expect, test } from "bun:test";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("the window scrolls only as far as the cursor's row needs, down and back up", () => {
  const { sut } = makeSUT();

  const tops = [0, 4, 5, 3, 2, 1].map((row) => sut.topFor(row, 10, 3));

  expect(tops).toEqual([0, 2, 3, 3, 2, 1]);
});

test("a scroll request puts the cursor's row at the top, centre or bottom, once for each request", () => {
  const { sut } = makeSUT();

  const tops = [
    sut.topFor(5, 20, 5, { seq: 1, to: "top" }),
    sut.topFor(5, 20, 5, { seq: 1, to: "top" }),
    sut.topFor(5, 20, 5, { seq: 2, to: "center" }),
    sut.topFor(5, 20, 5, { seq: 3, to: "bottom" }),
  ];

  expect(tops).toEqual([5, 5, 3, 1]);
});

test("a scroll by rows moves the window but never past the cursor's row", () => {
  const { sut } = makeSUT();
  sut.topFor(5, 20, 5, { seq: 1, to: "top" });

  const tops = [
    sut.topFor(5, 20, 5, { seq: 2, by: -1 }),
    sut.topFor(5, 20, 5, { seq: 3, by: 1 }),
    sut.topFor(5, 20, 5, { seq: 4, by: 1 }),
  ];

  expect(tops).toEqual([4, 5, 5]);
});

function makeSUT() {
  const sut = new FollowingTextWindow();
  trackForMemoryLeaks(sut, "FollowingTextWindow");
  return { sut };
}
