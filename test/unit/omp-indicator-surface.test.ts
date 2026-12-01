import { expect, test } from "bun:test";
import type { IndicatorRow } from "../../src/indicator.ts";
import { MeasuredTextCutter } from "../../src/measured-text-cutter.ts";
import { OmpIndicatorSurface } from "../../src/omp-indicator-surface.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("show sets a widget above the editor under a fixed key", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("a"), "above");

  expect(omp.messages).toEqual(["setWidget omp-stash aboveEditor"]);
});

test("show sets a widget below the editor", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("a"), "below");

  expect(omp.messages).toEqual(["setWidget omp-stash belowEditor"]);
});

test("rows below the editor are plain text", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("one", "two"), "below");

  expect(omp.drawn(80)).toEqual(["one", "two"]);
});

test("rows above the editor wear a yellow edge", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("one", "two"), "above");

  expect(omp.drawn(80)).toEqual(["<warning>▌</warning> one", "<warning>▌</warning> two"]);
});

test("a row wider than the width is cut with an ellipsis", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("abcdefghijklmnop"), "below");

  expect(omp.drawn(10)).toEqual(["abcdefghi…"]);
});

test("a row above the editor is cut to leave room for the edge", () => {
  const { sut, omp } = makeSUT();

  sut.show(rows("abcdefghijklmnop"), "above");

  expect(omp.drawn(12)).toEqual(["<warning>▌</warning> abcdefghi…"]);
});

test("showing again draws the new rows", () => {
  const { sut, omp } = makeSUT();
  sut.show(rows("old"), "below");

  sut.show(rows("new"), "below");

  expect(omp.drawn(80)).toEqual(["new"]);
});

test("showing again repaints through the host the widget received", () => {
  const { sut, omp } = makeSUT();
  sut.show(rows("old"), "below");
  omp.drawn(80);

  sut.show(rows("new"), "below");

  expect(omp.messages).toEqual(["setWidget omp-stash belowEditor", "requestRender"]);
});

test("showing in another placement sets the widget there", () => {
  const { sut, omp } = makeSUT();
  sut.show(rows("a"), "above");
  omp.drawn(80);

  sut.show(rows("a"), "below");

  expect(omp.messages).toEqual(["setWidget omp-stash aboveEditor", "setWidget omp-stash belowEditor"]);
});

test("hide removes the widget", () => {
  const { sut, omp } = makeSUT();
  sut.show(rows("a"), "above");

  sut.hide();

  expect(omp.messages).toEqual(["setWidget omp-stash aboveEditor", "setWidget omp-stash removed"]);
});

test("showing after hide sets the widget again", () => {
  const { sut, omp } = makeSUT();
  sut.show(rows("a"), "above");
  omp.drawn(80);
  sut.hide();

  sut.show(rows("b"), "above");

  expect(omp.messages).toEqual([
    "setWidget omp-stash aboveEditor",
    "setWidget omp-stash removed",
    "setWidget omp-stash aboveEditor",
  ]);
});

type Factory = (
  host: { requestRender(): void },
  theme: { fg(token: string, text: string): string },
) => { render(width: number): readonly string[] };

class OmpWidgetSpy {
  readonly messages: string[] = [];
  private factory: Factory | undefined;

  context = () => ({
    ui: {
      setWidget: (
        key: string,
        content: Factory | undefined,
        options?: { placement: "aboveEditor" | "belowEditor" },
      ): void => {
        this.messages.push(content ? `setWidget ${key} ${options?.placement}` : `setWidget ${key} removed`);
        this.factory = content;
      },
    },
  });

  drawn(width: number): readonly string[] {
    const host = { requestRender: () => this.messages.push("requestRender") };
    const theme = { fg: (token: string, text: string) => `<${token}>${text}</${token}>` };
    return this.factory!(host, theme).render(width);
  }
}

function rows(...texts: string[]): IndicatorRow[] {
  return texts.map((text) => ({ kind: "draft", text }));
}

function makeSUT() {
  const omp = new OmpWidgetSpy();
  const sut = new OmpIndicatorSurface(omp.context, new MeasuredTextCutter(Bun.stringWidth));
  trackForMemoryLeaks(sut, "OmpIndicatorSurface");
  trackForMemoryLeaks(omp, "OmpWidgetSpy");
  return { sut, omp };
}
