import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExternalEditor, Suspend } from "./external-editor.ts";

const LAST_LINE_BREAK = /\n$/;

export class OmpExternalEditor implements ExternalEditor {
  constructor(private readonly command: () => string | undefined) {}

  async edit(texts: string[], suspend: Suspend): Promise<(string | undefined)[] | "no editor"> {
    const command = this.command();
    if (!command) return "no editor";
    const folder = mkdtempSync(join(tmpdir(), "omp-stash-"));
    try {
      const files = texts.map((text, index) => {
        const file = join(folder, `draft-${index + 1}.md`);
        writeFileSync(file, text);
        return file;
      });
      const exit = await suspend(
        () =>
          Bun.spawn(["sh", "-c", `${command} "$@"`, "sh", ...files], {
            stdin: "inherit",
            stdout: "inherit",
            stderr: "inherit",
          }).exited,
      );
      if (exit !== 0) return texts.map(() => undefined);
      return files.map((file) => readFileSync(file, "utf8").replace(LAST_LINE_BREAK, ""));
    } finally {
      rmSync(folder, { recursive: true });
    }
  }
}
