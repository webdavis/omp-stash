import { expect, test } from "bun:test";
import { OmpClipboard } from "../../../src/clipboard/omp-clipboard.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("copy hands the text to omp's clipboard", () => {
  const copied: string[] = [];
  const { sut } = makeSUT(async (text) => {
    copied.push(text);
  });

  sut.copy("fix the retry loop");

  expect(copied).toEqual(["fix the retry loop"]);
});

test("a copy that omp's clipboard fails is let go", async () => {
  const { sut } = makeSUT(() => Promise.reject(new Error("no clipboard")));

  sut.copy("fix the retry loop");

  expect(await Bun.sleep(0)).toBeUndefined();
});

test("read gives the text of omp's clipboard", async () => {
  const { sut } = makeSUT(undefined, async () => "from another app");

  expect(await sut.read()).toBe("from another app");
});

test("a read that omp's clipboard fails gives no text", async () => {
  const { sut } = makeSUT(undefined, () => Promise.reject(new Error("no clipboard")));

  expect(await sut.read()).toBe("");
});

function makeSUT(
  copyText: (text: string) => Promise<void> = async () => {},
  readText: () => Promise<string> = async () => "",
) {
  const sut = new OmpClipboard(copyText, readText);
  trackForMemoryLeaks(sut, "OmpClipboard");
  return { sut };
}
