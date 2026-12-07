import type { ExtensionRender, ExtensionTheme, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { PickerHint } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerView } from "./picker-view.ts";
import { pickerLinesOf } from "./picker-lines.ts";
import { SEPARATOR } from "../place/row-text.ts";
import type { TextCutter } from "./text-cutter.ts";

type PickerKeyEvent = { id: string; text?: string; kind?: "press" | "repeat" | "release" };
export type PickerCanvas = { paint(width: number): readonly string[]; onKey(key: PickerKeyEvent): boolean };
type PickerFactory<Render> = (
  host: Pick<ExtensionUiHost, "requestRender">,
  theme: Pick<ExtensionTheme, "fg">,
  keybindings: unknown,
  done: (result: void) => void,
) => Render;

type PickerContext<Render> = {
  ui: { custom(factory: PickerFactory<Render>, options: { overlay: true }): Promise<void> };
};

const KEY_RELEASE = "release";
const HINT_COLOR = "dim";

export class OmpPickerView<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PickerContext<Render>,
    private readonly canvas: (props: PickerCanvas) => Render,
    private readonly cutter: TextCutter,
  ) {}

  show(model: PickerModel): Promise<void> {
    return this.context().ui.custom(
      (host, theme, _keybindings, done) =>
        this.canvas({
          paint: (width) => [
            ...pickerLinesOf(model.snapshot()).map((line) => this.cutter.cut(line, width)),
            ...this.hintLines(model.hints(), width).map((line) => theme.fg(HINT_COLOR, line)),
          ],
          onKey: (key) => {
            if (key.kind === KEY_RELEASE) return true;
            if (model.press({ id: key.id, printable: key.text }) === "closed") done();
            host.requestRender();
            return true;
          },
        }),
      { overlay: true },
    );
  }

  private hintLines(hints: PickerHint[], width: number): string[] {
    const lines: string[] = [];
    for (const hint of hints.map(({ key, does }) => `${key} ${does}`)) {
      const joined = [...lines.slice(-1), hint].join(SEPARATOR);
      if (lines.length > 0 && this.cutter.widthOf(joined) <= width) lines[lines.length - 1] = joined;
      else lines.push(this.cutter.cut(hint, width));
    }
    return lines;
  }
}
