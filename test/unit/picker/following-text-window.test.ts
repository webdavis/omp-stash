import { expect, test } from "bun:test";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("the window scrolls only as far as the cursor's row needs, down and back up", () => {
  const { sut } = makeSUT();

  const tops = [0, 4, 5, 3, 2, 1].map((row) => sut.topFor(row, 10, 3));

  expect(tops).toEqual([0, 2, 3, 3, 2, 1]);
});

function makeSUT() {
  const sut = new FollowingTextWindow();
  trackForMemoryLeaks(sut, "FollowingTextWindow");
  return { sut };
}
