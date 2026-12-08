import { expect, test } from "bun:test";
import { OmpMarkdown } from "../../../src/picker/omp-markdown.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

function plain(rows: string[]): string[] {
  return rows.map((row) => Bun.stripANSI(row).trimEnd());
}

test("a draft is drawn without its markdown marks, as omp draws a reply", () => {
  const { sut } = makeSUT();

  const rows = sut.rows("## Title\n\n- **bold** item", 30, []);

  expect(plain(rows)).toEqual(["Title", "", "- bold item"]);
});

function makeSUT() {
  const sut = new OmpMarkdown();
  trackForMemoryLeaks(sut, "OmpMarkdown");
  return { sut };
}
