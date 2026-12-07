import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import type { Outside } from "../../src/omp-stash-with.ts";

type PickerProps = Parameters<Outside["canvas"]>[0];
type PickerShown = { scope: string; selected: number; drafts: string[][]; hints: string[] };

const SEPARATOR = " · ";

type Kind = "main" | "sub";

export class OmpSpy {
  promptText = "";
  widget: unknown;
  tickers = 0;
  sessionId = "session-1";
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

  pickerShown(): PickerShown {
    const [filter, ...lines] = this.picker!.paint(80);
    const rows = lines.filter((line) => line.startsWith("› ") || line.startsWith("  "));
    return {
      scope: filter.split(SEPARATOR)[1],
      selected: rows.findIndex((line) => line.startsWith("›")),
      drafts: rows.map((line) => line.slice(2).split(SEPARATOR)),
      hints: lines.slice(rows.length).join(SEPARATOR).split(SEPARATOR),
    };
  }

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
      sessionManager: { getSessionId: () => this.sessionId },
      ui: this.ui,
      setInterval: () => {
        this.tickers += 1;
        return {};
      },
      clearTimer: () => {},
    } as never;
  }
}
