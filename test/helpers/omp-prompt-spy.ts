import type { PickerKey } from "../../src/picker/picker.ts";
import type { PickerSheet } from "../../src/picker/picker-sheet.ts";

type Look = () => PickerSheet;
type Drawn = Look | "the keyboard view";
type Widget = (host: { size(): { columns: number; rows: number } }) => Drawn;
type KeyboardView = (host: unknown, theme: unknown, keybindings: unknown, done: () => void) => Drawn;
type InputListener = (data: string) => { consume: true } | undefined;

export class OmpPromptSpy {
  readonly messages: string[] = [];
  columns = 80;
  rows = 24;
  painted: PickerSheet | undefined;
  private widget: Widget | undefined;
  private listener: InputListener | undefined;
  private pressKey: ((key: PickerKey) => void) | undefined;

  context = () => ({
    ui: {
      setWidget: (key: string, content: Widget | undefined, options?: { placement: "belowEditor" }): void => {
        this.messages.push(content ? `setWidget ${key} ${options?.placement}` : `setWidget ${key} removed`);
        this.widget = content;
      },
      onTerminalInput: (listener: InputListener): (() => void) => {
        this.messages.push("onTerminalInput");
        this.listener = listener;
        return () => {
          this.messages.push("input released");
          this.listener = undefined;
        };
      },
      custom: (view: KeyboardView, options: { overlay: true }): Promise<void> => {
        this.messages.push(`custom overlay ${options.overlay}`);
        const { promise, resolve } = Promise.withResolvers<void>();
        view(undefined, undefined, undefined, () => {
          this.messages.push("keyboard released");
          resolve();
        });
        return promise;
      },
    },
  });

  keysIn = (data: string): PickerKey[] =>
    data === "" ? [] : data.split(" ").map((id) => ({ id, printable: id.length === 1 ? id : undefined }));

  sheet = (look: Look) => ({
    render: look,
    redraw: (): void => {
      this.messages.push("redraw");
      this.painted = look();
    },
  });

  keyboard = (press: (key: PickerKey) => void): Drawn => {
    this.pressKey = press;
    return "the keyboard view";
  };

  mount(): void {
    this.painted = this.drawn()();
  }

  input(data: string): { consume: true } | undefined {
    return this.listener?.(data);
  }

  press(keys: string): void {
    for (const key of this.keysIn(keys)) this.pressKey?.(key);
  }

  drawn(): Look {
    return this.widget!({ size: () => ({ columns: this.columns, rows: this.rows }) }) as Look;
  }
}
