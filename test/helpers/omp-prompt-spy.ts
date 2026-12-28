import type { PickerKey } from "../../src/picker/picker.ts";
import type { SheetPointer } from "../../src/picker/omp-prompt-picker.ts";
import type { PickerSheet } from "../../src/picker/picker-sheet.ts";

type Look = () => PickerSheet;
type Drawn = Look | "the keyboard view";
type Widget = (host: { size(): { columns: number; rows: number } }) => Drawn;
type KeyboardView = (host: OmpPromptSpy["host"], theme: unknown, keybindings: unknown, done: () => void) => Drawn;

export class OmpPromptSpy {
  readonly messages: string[] = [];
  columns = 80;
  rows = 24;
  painted: PickerSheet | undefined;
  keyboardRefusal: Error | undefined;
  private widget: Widget | undefined;
  private pressKey: ((key: PickerKey) => void) | undefined;
  private pointed: ((pointer: SheetPointer) => boolean) | undefined;

  readonly host = {
    suspend: async <R>(run: () => Promise<R>): Promise<R> => {
      this.messages.push("suspend");
      const result = await run();
      this.messages.push("resume");
      return result;
    },
  };

  context = () => ({
    ui: {
      setWidget: (key: string, content: Widget | undefined, options?: { placement: "belowEditor" }): void => {
        this.messages.push(content ? `setWidget ${key} ${options?.placement}` : `setWidget ${key} removed`);
        this.widget = content;
      },
      custom: (view: KeyboardView, options: { overlay: true; mouse: string }): Promise<void> => {
        this.messages.push(`custom overlay ${options.overlay} mouse ${options.mouse}`);
        if (this.keyboardRefusal) return Promise.reject(this.keyboardRefusal);
        const { promise, resolve } = Promise.withResolvers<void>();
        view(this.host, undefined, undefined, () => {
          this.messages.push("keyboard released");
          resolve();
        });
        return promise;
      },
    },
  });

  sheet = (look: Look, pointed: (pointer: SheetPointer) => boolean) => {
    this.pointed = pointed;
    return {
      render: look,
      redraw: (): void => {
        this.messages.push("redraw");
        this.painted = look();
      },
    };
  };

  keyboard = (press: (key: PickerKey) => void): Drawn => {
    this.pressKey = press;
    return "the keyboard view";
  };

  mount(): void {
    this.painted = this.drawn()();
  }

  press(keys: string): void {
    for (const id of keys.split(" ")) this.pressKey?.({ id, printable: id.length === 1 ? id : undefined });
  }

  point(pointer: SheetPointer): boolean | undefined {
    return this.pointed?.(pointer);
  }

  drawn(): Look {
    return this.widget!({ size: () => ({ columns: this.columns, rows: this.rows }) }) as Look;
  }
}
