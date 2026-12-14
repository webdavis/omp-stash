import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Suspend } from "../../../src/picker/external-editor.ts";
import { OmpExternalEditor } from "../../../src/picker/omp-external-editor.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

// Each test starts a real shell, which takes longer than the unit tests' limit when the suite runs in full.
setDefaultTimeout(5_000);

const scratch = mkdtempSync(join(tmpdir(), "omp-stash-editor-test-"));

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

test("each text opens as a file in the editor, while omp is suspended, and comes back without its last line break", async () => {
  const editor = script('for file; do printf \'%s, edited\\n\' "$(cat "$file")" > "$file"; done');
  const { sut, suspended } = makeSUT(editor);

  const texts = await sut.edit(["one", "two\nlines"], suspended.suspend);

  expect(texts).toEqual(["one, edited", "two\nlines, edited"]);
  expect(suspended.runs).toBe(1);
});

test("an editor that exits with a failure gives back no text", async () => {
  const { sut, suspended } = makeSUT(script('for file; do echo changed > "$file"; done; exit 1'));

  const texts = await sut.edit(["one", "two"], suspended.suspend);

  expect(texts).toEqual([undefined, undefined]);
});

test("the files are gone once the editor is done, even when it fails", async () => {
  const log = join(scratch, "opened.txt");
  const { sut, suspended } = makeSUT(script(`printf '%s' "$1" > "${log}"; exit 1`));

  await sut.edit(["one"], suspended.suspend);

  expect(existsSync(dirname(readFileSync(log, "utf8")))).toBe(false);
});

test("with no editor set nothing opens", async () => {
  const { sut, suspended } = makeSUT(undefined);

  const texts = await sut.edit(["one"], suspended.suspend);

  expect(texts).toBe("no editor");
  expect(suspended.runs).toBe(0);
});

function script(body: string): string {
  const path = join(scratch, `editor-${crypto.randomUUID()}.sh`);
  writeFileSync(path, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return path;
}

function makeSUT(command: string | undefined) {
  const suspended: { runs: number; suspend: Suspend } = {
    runs: 0,
    suspend: async (run) => {
      suspended.runs++;
      return run();
    },
  };
  const sut = new OmpExternalEditor(() => command);
  trackForMemoryLeaks(sut, "OmpExternalEditor");
  return { sut, suspended };
}
