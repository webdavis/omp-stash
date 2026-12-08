import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeThemeFiles } from "../../../src/theme/node-theme-files.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const scratch = mkdtempSync(join(tmpdir(), "omp-stash-theme-test-"));

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

test("a theme file gives its text and the time it last changed", () => {
  const { sut } = makeSUT();
  const path = join(scratch, "mine.json");
  writeFileSync(path, `{"colors":{}}`);
  utimesSync(path, 1000, 2000);

  expect([sut.text(path), sut.modified(path)]).toEqual([`{"colors":{}}`, 2_000_000]);
});

test("a missing theme file gives neither text nor a time", () => {
  const { sut } = makeSUT();
  const path = join(scratch, "missing.json");

  expect([sut.text(path), sut.modified(path)]).toEqual([undefined, undefined]);
});

function makeSUT() {
  const sut = new NodeThemeFiles();
  trackForMemoryLeaks(sut, "NodeThemeFiles");
  return { sut };
}
