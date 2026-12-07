import type { PickerKey } from "../../src/picker/picker.ts";
import type { PickerSheet } from "../../src/picker/picker-sheet.ts";

type Look = () => PickerSheet;
type Widget = (host: { size(): { columns: number; rows: number } }) => Look;
type InputListener = (data: string) => { consume: true } | undefined;

export class OmpPromptSpy {
  readonly messages: string[] = [];
  columns = 80;
  rows = 24;
  painted: PickerSheet | undefined;
  private widget: Widget | undefined;
  private listener: InputListener | undefined;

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

  mount(): void {
    this.painted = this.drawn()();
  }

  input(data: string): { consume: true } | undefined {
    return this.listener?.(data);
  }

  drawn(): Look {
    return this.widget!({ size: () => ({ columns: this.columns, rows: this.rows }) });
  }
}
