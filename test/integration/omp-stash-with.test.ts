import { Database as BunHandle } from "bun:sqlite";
import { expect, test } from "bun:test";
import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import { BunDatabase } from "../../src/bun-database.ts";
import type { Database } from "../../src/database.ts";
import type { DatabaseOpener } from "../../src/database-opener.ts";
import { MigratedDatabaseOpener } from "../../src/migrated-database-opener.ts";
import { ompStashWith, type Outside } from "../../src/omp-stash-with.ts";
import { ProcessEnvironment } from "../../src/process-environment.ts";
import type { RealPaths } from "../../src/real-paths.ts";
import type { SetupNotices } from "../../src/setup-notices.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { ClockStub } from "../helpers/clock-stub.ts";
import { FileIdentityStub } from "../helpers/file-identity-stub.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const STASH_KEY = "alt+s";

test("a draft stashed with the stash key comes back with the stash key", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);
  await omp.press(STASH_KEY);

  expect(omp.promptText).toBe("half a thought");
});

test("the indicator shows while a draft is stashed", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);

  expect(omp.widget).toBeFunction();
});

test("the indicator goes away when the stack is empty", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);
  await omp.press(STASH_KEY);

  expect(omp.widget).toBeUndefined();
});

test("the stash key does nothing in a subagent session", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession("sub");

  await omp.press(STASH_KEY, "sub");

  expect(omp.promptText).toBe("half a thought");
});

class MemoryDatabaseOpener implements DatabaseOpener {
  private readonly database = new BunDatabase(new BunHandle(":memory:"));

  open(): Database {
    return this.database;
  }
}

class IdentityRealPaths implements RealPaths {
  realPath(path: string): string {
    return path;
  }
}

class OmpFake {
  promptText = "";
  widget: unknown;
  private readonly handlers = new Map<string, (event: never, ctx: never) => unknown>();
  private readonly shortcuts = new Map<string, (ctx: never) => unknown>();
  private readonly ui = {
    getEditorText: () => this.promptText,
    setEditorText: (text: string) => {
      this.promptText = text;
    },
    pasteToEditor: (text: string) => {
      this.promptText += text;
    },
    setWidget: (_key: string, content: unknown) => {
      this.widget = content;
    },
    notify: () => {},
    custom: async () => {},
  };

  exec = async (): Promise<ExecResult> => ({ stdout: "", stderr: "", code: 1, killed: false });

  on = (event: string, handler: (event: never, ctx: never) => unknown): void => {
    this.handlers.set(event, handler);
  };

  registerShortcut = (key: string, options: { handler: (ctx: never) => unknown }): void => {
    this.shortcuts.set(key, options.handler);
  };

  registerCommand = (): void => {};

  getShortcutConflict = (): undefined => undefined;

  startSession(kind: "main" | "sub" = "main"): unknown {
    return this.handlers.get("session_start")!({ type: "session_start" } as never, this.contextOf(kind));
  }

  async press(key: string, kind: "main" | "sub" = "main"): Promise<void> {
    await this.shortcuts.get(key)!(this.contextOf(kind));
    await Bun.sleep(0);
  }

  private contextOf(kind: "main" | "sub"): never {
    return {
      cwd: "/work",
      hasUI: true,
      agent: { kind },
      sessionManager: { getSessionId: () => "session-1" },
      ui: this.ui,
      setInterval: () => ({}),
      clearTimer: () => {},
    } as never;
  }
}

async function makeSUT() {
  const omp = new OmpFake();
  const outside: Outside = {
    omp,
    startupFolder: "/work",
    environment: new ProcessEnvironment({}),
    clock: new ClockStub(new Date(0)),
    realPaths: new IdentityRealPaths(),
    stashPath: new StashPathStub("/stash.db"),
    pluginSettings: async () => ({}),
    databaseOpener: (notices: SetupNotices) =>
      new MigratedDatabaseOpener(new MemoryDatabaseOpener(), new UserVersionSchema(), notices),
    fileIdentity: new FileIdentityStub(),
    canvas: (props) => ({ render: () => props.paint(80) }),
  };
  await ompStashWith(outside);
  trackForMemoryLeaks(omp, "OmpFake");
  return { omp };
}
