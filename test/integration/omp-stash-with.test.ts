import { Database as BunHandle } from "bun:sqlite";
import { expect, test } from "bun:test";
import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import { BunDatabase } from "../../src/bun-database.ts";
import type { Database } from "../../src/database.ts";
import type { DatabaseOpener } from "../../src/database-opener.ts";
import { MeasuredTextCutter } from "../../src/measured-text-cutter.ts";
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

test("a rejected setting found at startup is warned once the session starts", async () => {
  const { omp } = await makeSUT({ settings: { view: "grid" } });

  await omp.startSession();

  expect(omp.notices).toEqual(['warning omp-stash: view "grid" is not allowed, using list']);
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

type Kind = "main" | "sub";
type PickerProps = Parameters<Outside["canvas"]>[0];

class OmpFake {
  promptText = "";
  widget: unknown;
  picker: PickerProps | undefined;
  readonly notices: string[] = [];
  private readonly handlers = new Map<string, (event: never, ctx: never) => unknown>();
  private readonly shortcuts = new Map<string, (ctx: never) => unknown>();
  private readonly commands = new Map<string, (args: string, ctx: never) => unknown>();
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
    notify: (message: string, type?: string) => {
      this.notices.push(`${type} ${message}`);
    },
    custom: (factory: (host: never, theme: never, keybindings: never, done: () => void) => unknown) =>
      new Promise<void>((done) => {
        factory({ requestRender: () => {} } as never, undefined as never, undefined as never, done);
      }),
  };

  exec = async (): Promise<ExecResult> => ({ stdout: "", stderr: "", code: 1, killed: false });

  on = (event: string, handler: (event: never, ctx: never) => unknown): void => {
    this.handlers.set(event, handler);
  };

  registerShortcut = (key: string, options: { handler: (ctx: never) => unknown }): void => {
    this.shortcuts.set(key, options.handler);
  };

  registerCommand = (name: string, options: { handler: (args: string, ctx: never) => unknown }): void => {
    this.commands.set(name, options.handler);
  };

  getShortcutConflict = (): undefined => undefined;

  canvas = (props: PickerProps) => {
    this.picker = props;
    return { render: () => props.paint(80) };
  };

  startSession(kind: Kind = "main"): unknown {
    return this.fire("session_start", { type: "session_start" }, kind);
  }

  async fire(event: string, payload: object, kind: Kind = "main"): Promise<void> {
    await this.handlers.get(event)!(payload as never, this.contextOf(kind));
    await Bun.sleep(0);
  }

  async press(key: string, kind: Kind = "main"): Promise<void> {
    void this.shortcuts.get(key)!(this.contextOf(kind));
    await Bun.sleep(0);
  }

  async run(command: string, args = ""): Promise<void> {
    await this.commands.get(command)!(args, this.contextOf("main"));
  }

  private contextOf(kind: Kind): never {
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

async function makeSUT({ settings = {} }: { settings?: Record<string, unknown> } = {}) {
  const omp = new OmpFake();
  const outside: Outside = {
    omp,
    startupFolder: "/work",
    environment: new ProcessEnvironment({}),
    clock: new ClockStub(new Date(0)),
    realPaths: new IdentityRealPaths(),
    stashPath: new StashPathStub("/stash.db"),
    pluginSettings: async () => settings,
    databaseOpener: (notices: SetupNotices) =>
      new MigratedDatabaseOpener(new MemoryDatabaseOpener(), new UserVersionSchema(), notices),
    fileIdentity: new FileIdentityStub(),
    canvas: omp.canvas,
    textCutter: new MeasuredTextCutter(Bun.stringWidth),
  };
  await ompStashWith(outside);
  trackForMemoryLeaks(omp, "OmpFake");
  return { omp };
}
