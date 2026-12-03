import { expect, test } from "bun:test";
import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import { MeasuredTextCutter } from "../../src/measured-text-cutter.ts";
import { ompStashWith, type Outside } from "../../src/omp-stash-with.ts";
import { ProcessEnvironment } from "../../src/process-environment.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { ClockStub } from "../helpers/clock-stub.ts";
import { memoryDatabase } from "../helpers/memory-database.ts";
import { RealPathsSpy } from "../helpers/real-paths-spy.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const STASH_KEY = "alt+s";
const PICK_KEY = "alt+shift+s";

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

  expect(omp.indicatorLines()).toEqual(["▌ stash 1 · alt+s stash · alt+shift+s pick", "▌ 1 now half a thought", "▌ "]);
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

test("the pick key does nothing in a subagent session", async () => {
  const { omp } = await makeSUT();
  await omp.startSession("sub");

  await omp.press(PICK_KEY, "sub");

  expect(omp.picker).toBeUndefined();
});

test("an accepted prompt in a subagent session brings no draft back", async () => {
  const { omp } = await makeSUT({ settings: { autoRestore: true } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.fire("message_start", { message: { role: "user" } }, "sub");

  expect(omp.promptText).toBe("");
});

test("the indicator is not drawn or polled when a subagent session starts", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.startSession("sub");

  expect(omp.widget).toBeUndefined();
  expect(omp.tickers).toBe(1);
});

test("a store change while a subagent session is current draws nothing", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "first thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.promptText = "second thought";
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);
  await omp.fire("message_start", { message: { role: "user" } }, "sub");
  omp.widget = undefined;

  omp.picker?.onKey({ id: "ctrl+x" });
  omp.picker?.onKey({ id: "escape" });
  await Bun.sleep(0);

  expect(omp.widget).toBeUndefined();
});

test("a rejected setting found at startup is warned once the session starts", async () => {
  const { omp } = await makeSUT({ settings: { view: "grid" } });

  await omp.startSession();

  expect(omp.notices).toEqual(['warning omp-stash: view "grid" is not allowed, using list']);
});

test("the pick key opens the picker on the stashed drafts and enter brings one back", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.press(PICK_KEY);
  const shown = omp.picker?.paint(80);
  omp.picker?.onKey({ id: "enter" });

  expect(shown?.slice(0, 2)).toEqual(["omp-stash · path · ", "› half a thought · now · /work"]);
  expect(omp.promptText).toBe("half a thought");
});

test("the stash command reports the count, the scope, auto-restore and the database", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash");

  expect(omp.notices).toEqual(["info omp-stash: 1 stashed (path), auto-restore off, database /stash.db"]);
});

test("with auto-restore turned on by the stash command, the draft comes back after the next accepted prompt", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash", "auto");
  await omp.fire("message_start", { message: { role: "user" } });

  expect(omp.notices).toEqual(["info omp-stash: ✓ auto-restore on"]);
  expect(omp.promptText).toBe("half a thought");
});

test("a user message the agent sent does not bring the draft back", async () => {
  const { omp } = await makeSUT({ settings: { autoRestore: true } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.fire("message_start", { message: { role: "user", attribution: "agent" } });

  expect(omp.promptText).toBe("");
});

test("the indicator is drawn again after a session switch", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.fire("session_switch", { type: "session_switch" });

  expect(omp.indicatorLines()).toContain("▌ 1 now half a thought");
});

test("the indicator is drawn again after a session branch", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.fire("session_branch", { type: "session_branch" });

  expect(omp.indicatorLines()).toContain("▌ 1 now half a thought");
});

test("auto-restore turned on by the stash command is off again in a new session", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.run("stash", "auto");

  await omp.fire("session_switch", { type: "session_switch", reason: "new" });
  await omp.fire("message_start", { message: { role: "user" } });

  expect(omp.promptText).toBe("");
});

test("the indicator summary shows auto-restore turned on by the stash command at once", async () => {
  const { omp } = await makeSUT({ settings: { view: "summary" } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash", "auto");

  expect(omp.indicatorLines()[0]).toEndWith("auto on");
});

test("the picker shows how to use it under the drafts", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.press(PICK_KEY);

  expect(omp.picker?.paint(80).slice(2)).toEqual([
    "type to filter · ↑/↓ move · enter insert · ctrl+a at start · ctrl+e at end",
    "ctrl+x delete · ctrl+- undo · ctrl+space scope · esc close",
  ]);
});

test("a picker key set in the settings works in the picker", async () => {
  const { omp } = await makeSUT({ settings: { pickerScopeKeys: "tab" } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);

  omp.picker?.onKey({ id: "tab" });

  expect(omp.picker?.paint(80)[0]).toBe("omp-stash · project · ");
});

test("the picker opens at the scope setting", async () => {
  const { omp } = await makeSUT({ settings: { scope: "project" } });
  await omp.startSession();

  await omp.press(PICK_KEY);

  expect(omp.picker?.paint(80)[0]).toBe("omp-stash · project · ");
});

type Kind = "main" | "sub";
type PickerProps = Parameters<Outside["canvas"]>[0];

class OmpFake {
  promptText = "";
  widget: unknown;
  tickers = 0;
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
        factory(
          { requestRender: () => {} } as never,
          { fg: (_color: string, text: string) => text } as never,
          undefined as never,
          done,
        );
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

  indicatorLines(): readonly string[] {
    const draw = this.widget as (host: unknown, theme: unknown) => { render(width: number): readonly string[] };
    return draw({ requestRender: () => {} }, { fg: (_color: string, text: string) => text }).render(80);
  }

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
      setInterval: () => {
        this.tickers += 1;
        return {};
      },
      clearTimer: () => {},
    } as never;
  }
}

async function makeSUT({ settings = {} }: { settings?: Record<string, unknown> } = {}) {
  const omp = new OmpFake();
  const { database: memory } = memoryDatabase(new UserVersionSchema());
  const outside: Outside = {
    omp,
    startupFolder: "/work",
    environment: new ProcessEnvironment({}),
    clock: new ClockStub(new Date(0)),
    realPaths: new RealPathsSpy((path) => path),
    stashPath: new StashPathStub("/stash.db"),
    pluginSettings: async () => settings,
    database: () => memory,
    canvas: omp.canvas,
    textCutter: new MeasuredTextCutter(Bun.stringWidth),
  };
  await ompStashWith(outside);
  trackForMemoryLeaks(omp, "OmpFake");
  return { omp };
}
