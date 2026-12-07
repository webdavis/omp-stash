import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { PickerKey } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import { pickerSheetOf, type PickerSheet } from "./picker-sheet.ts";
import type { PickerView } from "./picker-view.ts";
import type { TextCutter } from "./text-cutter.ts";

export type InputKeys = (data: string) => PickerKey[];
type PickerWidget<Render> = (host: Pick<ExtensionUiHost, "size">) => Render;
type PromptContext<Render> = {
  ui: {
    setWidget(key: string, content: PickerWidget<Render> | undefined, options?: { placement: "belowEditor" }): void;
  };
};

const WIDGET_KEY = "omp-stash-picker";
const UNDER_THE_PROMPT = { placement: "belowEditor" } as const;

export class OmpPromptPicker<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PromptContext<Render>,
    private readonly keysIn: InputKeys,
    private readonly sheet: (look: () => PickerSheet) => Render,
    private readonly cutter: TextCutter,
  ) {}

  show(model: PickerModel): Promise<void> {
    const { ui } = this.context();
    ui.setWidget(
      WIDGET_KEY,
      (host) => {
        const columns = host.size().columns;
        return this.sheet(() => pickerSheetOf(model.snapshot(), model.hints(), columns, this.cutter));
      },
      UNDER_THE_PROMPT,
    );
    return new Promise(() => {});
  }
}
