import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import type { PickerKey } from "../../src/picker/picker.ts";
import type { PickerSheet } from "../../src/picker/picker-sheet.ts";
import type { Span } from "../../src/picker/span.ts";

type PickerWidget = (host: { size(): { columns: number; rows: number } }) => unknown;
type PickerShown = { scope: string; selected: number; drafts: string[][]; hints: string[] };

const PICKER_WIDGET = "omp-stash-picker";

const SEPARATOR = " · ";

type Kind = "main" | "sub";

export class OmpSpy {
  promptText = "";
  widget: unknown;
  tickers = 0;
  sessionId = "session-1";
  pickerPlacement: string | undefined;
  private pickerWidget: PickerWidget | undefined;
  private pickerLook: (() => PickerSheet) | undefined;
  private pickerInput: ((data: string) => unknown) | undefined;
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
    setWidget: (key: string, content: unknown, options?: { placement?: string }) => {
      if (key !== PICKER_WIDGET) this.widget = content;
      else {
        this.pickerWidget = content as PickerWidget | undefined;
        this.pickerPlacement = content ? options?.placement : undefined;
      }
    },
    notify: (message: string, type?: string) => {
      this.notices.push(`${type} ${message}`);
    },
    onTerminalInput: (listener: (data: string) => unknown) => {
      this.pickerInput = listener;
      return () => {
        this.pickerInput = undefined;
      };
    },
    custom: (view: (host: unknown, theme: unknown, keybindings: unknown, done: () => void) => unknown) => {
      const { promise, resolve } = Promise.withResolvers<void>();
      view(undefined, undefined, undefined, resolve);
      return promise;
    },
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

  inputKeys = (data: string): PickerKey[] => [{ id: data }];

  sheet = (look: () => PickerSheet) => {
    this.pickerLook = look;
    return { render: { render: () => [] }, redraw: () => {} };
  };

  keyboard = () => ({ render: () => [] });

  get picker(): { onKey(key: PickerKey): void } | undefined {
    return this.pickerWidget && { onKey: (key) => void this.pickerInput?.(key.id) };
  }

  pickerShown(): PickerShown {
    this.pickerWidget!({ size: () => ({ columns: 80, rows: 24 }) });
    const sheet = this.pickerLook!();
    const texts = (spans: Span[]) => spans.map((span) => span.t.trim());
    const table = sheet.term.notes.flatMap((note) => (typeof note === "string" ? [] : [texts(note)]));
    const column = (at: number) =>
      table.flatMap((cells) => (at < cells.length ? [`${cells[at]} ${cells[at + 1]}`] : []));
    return {
      scope: sheet.title.split(SEPARATOR)[1],
      selected: Number(sheet.selected),
      drafts: sheet.items.map(({ id }) => texts(sheet.term.rows[id])),
      hints: [...column(0), ...column(2)],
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
