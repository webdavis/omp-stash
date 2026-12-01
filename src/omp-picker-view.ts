import type { ExtensionRender, ExtensionTheme, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { PickerModel } from "./picker-model.ts";
import type { PickerView } from "./picker-view.ts";
import type { PickerSnapshot } from "./picker.ts";
import { SEPARATOR, firstLineOf } from "./row-text.ts";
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
const HEADING = "omp-stash";
const SELECTED_MARKER = "›";
const IDLE_MARKER = " ";
const HINT_COLOR = "dim";

function linesOf(snapshot: PickerSnapshot): string[] {
  const filter = [HEADING, snapshot.scope, snapshot.query].join(SEPARATOR);
  const rows = snapshot.rows.map((row) => {
    const marker = row.selected ? SELECTED_MARKER : IDLE_MARKER;
    return `${marker} ${firstLineOf(row.text)}${SEPARATOR}${row.age}${SEPARATOR}${row.context}`;
  });
  return [filter, ...(snapshot.empty ? [snapshot.empty] : rows)];
}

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
            ...linesOf(model.snapshot()).map((line) => this.cutter.cut(line, width)),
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

  private hintLines(hints: string[], width: number): string[] {
    const lines: string[] = [];
    for (const hint of hints) {
      const joined = [...lines.slice(-1), hint].join(SEPARATOR);
      if (lines.length > 0 && this.cutter.widthOf(joined) <= width) lines[lines.length - 1] = joined;
      else lines.push(this.cutter.cut(hint, width));
    }
    return lines;
  }
}
