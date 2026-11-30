import { dirname, join } from "node:path";

const CHILD_SCRIPT = join(dirname(import.meta.path), "child.ts");

export type ChildResult = { exitCode: number; output: string };

export async function runChildren(commands: string[][]): Promise<ChildResult[]> {
  const children = commands.map((command) =>
    Bun.spawn([process.execPath, CHILD_SCRIPT, ...command], { stdout: "pipe", stderr: "pipe" }),
  );
  return Promise.all(
    children.map(async (child) => {
      const [output, errors, exitCode] = await Promise.all([
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
        child.exited,
      ]);
      return { exitCode, output: (output + errors).trim() };
    }),
  );
}
