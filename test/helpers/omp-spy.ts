import type { ExecResult } from "@oh-my-pi/pi-coding-agent";
import type { PickerKey } from "../../src/picker/picker.ts";
import type { PickerSheet } from "../../src/picker/picker-sheet.ts";
import type { Palette } from "../../src/theme/palette.ts";
import type { OmpAutocomplete } from "./omp-autocomplete-spy.ts";

type PickerWidget = (host: { size(): { columns: number; rows: number } }) => unknown;
type PickerShown = { scope: string; selected: number; rows: string[] };

const PICKER_WIDGET = "omp-stash-picker";
const SCOPE_OF_TAB: Record<string, string> = { "This folder": "path", "This project": "project", Everywhere: "all" };

type Kind = "main" | "sub";

const LIST_ACROSS_THE_BOX = { columns: 79, rows: 24 };

export class OmpSpy {
  promptText = "";
  widget: unknown;
  tickers = 0;
  sessionId = "session-1";
  pickerPlacement: string | undefined;
  private pickerWidget: PickerWidget | undefined;
  private pickerLook: (() => PickerSheet) | undefined;
  private pickerPress: ((key: PickerKey) => void) | undefined;
  readonly notices: string[] = [];
  readonly autocompleteFactories: ((current: OmpAutocomplete) => OmpAutocomplete)[] = [];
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
    custom: (view: (host: unknown, theme: unknown, keybindings: unknown, done: () => void) => unknown) => {
      const { promise, resolve } = Promise.withResolvers<void>();
      view(undefined, undefined, undefined, resolve);
      return promise;
    },
    addAutocompleteProvider: (factory: (current: OmpAutocomplete) => OmpAutocomplete) => {
      this.autocompleteFactories.push(factory);
    },
    onTerminalInput: () => () => {},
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

  sheet = (look: () => PickerSheet) => {
    this.pickerLook = look;
    return { render: { render: () => [] }, redraw: () => {} };
  };

  keyboard = (press: (key: PickerKey) => void) => {
    this.pickerPress = press;
    return { render: () => [] };
  };

  get picker(): { onKey(key: PickerKey): void } | undefined {
    return this.pickerWidget && { onKey: (key) => this.pickerPress?.(key) };
  }

  pickerShown(): PickerShown {
    this.pickerWidget!({ size: () => LIST_ACROSS_THE_BOX });
    const sheet = this.pickerLook!();
    const rows = sheet.term.stash.rows;
    const tab = rows.flat().find((span) => span.s?.includes("bg:tabOn"))!;
    return {
      scope: SCOPE_OF_TAB[tab.t.trim().replace(/ \d+$/, "")],
      selected: Number(sheet.selected),
      rows: rows.slice(1, -1).map((row) =>
        row
          .map((span) => span.t)
          .join("")
          .slice(2, -2)
          .trimEnd(),
      ),
    };
  }

  pickerPalette(): Palette {
    this.pickerWidget!({ size: () => LIST_ACROSS_THE_BOX });
    return this.pickerLook!().term.palette;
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
