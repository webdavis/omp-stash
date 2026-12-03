import { expect, test } from "bun:test";
import { Glob } from "bun";
import { basename, dirname, join, resolve } from "node:path";
import { readImports } from "../helpers/source-imports.ts";

type Sources = ReadonlyMap<string, string>;

const srcDir = resolve(import.meta.dir, "../../src");
const shellFiles = ["omp-stash.ts", "omp-stash-with.ts", "real-outside.ts", "current-context.ts"];
const adapterPrefixes = [
  "omp-",
  "sqlite-",
  "node-",
  "bun-",
  "git-",
  "system-",
  "process-",
  "disk-",
  "xdg-",
  "real-",
  "measured-",
  "reactive-",
];

const files = [...new Glob("**/*.ts").scanSync(srcDir)].sort();
const sources: Sources = new Map(
  await Promise.all(files.map(async (file) => [file, await Bun.file(join(srcDir, file)).text()] as const)),
);

function resolveImport(sources: Sources, file: string, specifier: string): string | undefined {
  const path = join(dirname(file), specifier);
  return [path, `${path}.ts`, `${path}/index.ts`].find((candidate) => sources.has(candidate));
}

function featureOf(file: string): string | undefined {
  const parts = file.split("/");
  return parts.length > 1 ? parts[0] : undefined;
}

function featureCycles(sources: Sources): string[] {
  const edges = new Map<string, Map<string, string>>();
  for (const [file, source] of sources) {
    const from = featureOf(file);
    if (!from) continue;
    for (const specifier of readImports(source).specifiers) {
      if (!specifier.startsWith(".")) continue;
      const target = resolveImport(sources, file, specifier);
      const to = target && featureOf(target);
      if (!to || to === from) continue;
      const targets = edges.get(from) ?? new Map<string, string>();
      if (!targets.has(to)) targets.set(to, `${file} -> ${target}`);
      edges.set(from, targets);
    }
  }

  const cycles: string[] = [];
  const findCycle = (path: string[]) => {
    for (const next of edges.get(path.at(-1)!)?.keys() ?? []) {
      if (next === path[0]) {
        const steps = path.map(
          (feature, i) =>
            `${feature} -> ${path[i + 1] ?? path[0]} (${edges.get(feature)!.get(path[i + 1] ?? path[0]!)})`,
        );
        cycles.push(steps.join(", "));
      } else if (!path.includes(next) && next > path[0]!) {
        findCycle([...path, next]);
      }
    }
  };
  for (const feature of edges.keys()) findCycle([feature]);
  return cycles;
}

function shellViolations(sources: Sources): string[] {
  return [...sources]
    .filter(
      ([file]) => !shellFiles.includes(file) && !adapterPrefixes.some((prefix) => basename(file).startsWith(prefix)),
    )
    .flatMap(([file, source]) => {
      const { specifiers, touchesProcess } = readImports(source);
      return [
        ...specifiers
          .filter((specifier) => /^(@oh-my-pi\/|node:|bun:|bun$)/.test(specifier))
          .map((specifier) => `${file} imports ${specifier}`),
        ...(touchesProcess ? [`${file} touches process`] : []),
      ];
    });
}

function unreadableImports(sources: Sources): string[] {
  return [...sources].flatMap(([file, source]) => {
    const { specifiers, computed } = readImports(source);
    return [
      ...specifiers
        .filter((specifier) => specifier.startsWith(".") && !resolveImport(sources, file, specifier))
        .map((specifier) => `${file} imports ${specifier}, which is no file`),
      ...(computed > 0 ? [`${file} imports a computed specifier`] : []),
    ];
  });
}

test("no two feature folders import each other", () => {
  expect(featureCycles(sources)).toEqual([]);
});

test("only the entry point and the adapters touch omp, Bun, Node or the process", () => {
  expect(shellViolations(sources)).toEqual([]);
});

test("every import names a package or a file that exists", () => {
  expect(unreadableImports(sources)).toEqual([]);
});

test("a folder import counts as an import of the folder's index", () => {
  const cycle = new Map([
    ["stash/stash-key-action.ts", 'import type { Verdict } from "../draft";'],
    ["draft/index.ts", 'export * from "./verdict.ts";'],
    ["draft/verdict.ts", 'import type { StashKeyAction } from "../stash/stash-key-action.ts";'],
  ]);

  const cycles = featureCycles(cycle);

  expect(cycles).toEqual([
    "draft -> stash (draft/verdict.ts -> stash/stash-key-action.ts), stash -> draft (stash/stash-key-action.ts -> draft/index.ts)",
  ]);
});

test("a top-level file outside the shell may not touch Node", () => {
  const stray = new Map([["not-an-entry.ts", 'import { readFileSync } from "node:fs";']]);

  const violations = shellViolations(stray);

  expect(violations).toEqual(["not-an-entry.ts imports node:fs"]);
});

test("a dynamic import written with backticks counts", () => {
  const backticks = new Map([["draft/verdict.ts", "const fs = await import(`node:fs`);"]]);

  const violations = shellViolations(backticks);

  expect(violations).toEqual(["draft/verdict.ts imports node:fs"]);
});

test("a type import counts by its module, not by a comment inside it", () => {
  const misleading = new Map([
    ["draft/verdict.ts", 'import type { ExtensionAPI } /* from "./feedback.ts" */ from "@oh-my-pi/pi-coding-agent";'],
  ]);

  const violations = shellViolations(misleading);

  expect(violations).toEqual(["draft/verdict.ts imports @oh-my-pi/pi-coding-agent"]);
});

test("comments and strings that look like imports do not count", () => {
  const lookalikes = new Map([
    ["draft/verdict.ts", '// import "node:fs";\nconst text = `import("node:fs") ${\'from "bun"\'}`;'],
  ]);

  const violations = shellViolations(lookalikes);

  expect(violations).toEqual([]);
});

test.each([
  "const home = process.env.HOME;",
  'const home = process["env"].HOME;',
  "const { env } = process;",
  "inspect(process);",
  "const current = process;",
])("a reference to the process counts: %s", (source) => {
  const touching = new Map([["draft/verdict.ts", source]]);

  const violations = shellViolations(touching);

  expect(violations).toEqual(["draft/verdict.ts touches process"]);
});

test.each([
  "// process.env.HOME",
  'const text = "process.env.HOME";',
  "const options = { process: true };",
  "const id = child.process.pid;",
])("process in a comment, string, key or member name does not count: %s", (source) => {
  const lookalike = new Map([["draft/verdict.ts", source]]);

  const violations = shellViolations(lookalike);

  expect(violations).toEqual([]);
});

test("a dynamic import of a computed module fails", () => {
  const computed = new Map([["draft/verdict.ts", "const fs = await import(`node:${name}`);"]]);

  const unreadable = unreadableImports(computed);

  expect(unreadable).toEqual(["draft/verdict.ts imports a computed specifier"]);
});

test.each(['const fs = require("node:fs");', "const fs = require(`node:fs`);", 'import fs = require("node:fs");'])(
  "a require counts as an import: %s",
  (source) => {
    const required = new Map([["draft/verdict.ts", source]]);

    const violations = shellViolations(required);

    expect(violations).toEqual(["draft/verdict.ts imports node:fs"]);
  },
);

test("a require of a computed module fails", () => {
  const computed = new Map([["draft/verdict.ts", "const fs = require(`node:${name}`);"]]);

  const unreadable = unreadableImports(computed);

  expect(unreadable).toEqual(["draft/verdict.ts imports a computed specifier"]);
});

test("a relative import of no file fails", () => {
  const missing = new Map([["draft/verdict.ts", 'export { clear } from "./missing.ts";']]);

  const unreadable = unreadableImports(missing);

  expect(unreadable).toEqual(["draft/verdict.ts imports ./missing.ts, which is no file"]);
});
