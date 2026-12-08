import { expect, test } from "bun:test";
import { paintedRow } from "../../../src/picker/omp-span-paint.ts";
import { PLUM } from "../../../src/theme/palette.ts";

const TRUECOLOR = { depth: "truecolor" } as const;
const FILL_BG = "\x1b[48;2;22;26;33m";
const TEXT_FG = "\x1b[38;2;229;229;231m";
const RESET = "\x1b[0m";

test("a span is painted on its background, in its colour, then reset", () => {
  const row = paintedRow([{ t: "hi", s: "text bg:fill" }], PLUM, TRUECOLOR);

  expect(row).toBe(`${FILL_BG}${TEXT_FG}hi${RESET}`);
});

test("bold, italic and underline are painted after the colours", () => {
  const row = paintedRow([{ t: "hi", s: "underline italic text bold" }], PLUM, TRUECOLOR);

  expect(row).toBe(`${TEXT_FG}\x1b[1m\x1b[3m\x1b[4mhi${RESET}`);
});

test("a span without a style is painted as it is", () => {
  const row = paintedRow([{ t: "a" }, { t: "b", s: "text" }], PLUM, TRUECOLOR);

  expect(row).toBe(`a${TEXT_FG}b${RESET}`);
});

test("a word that names no colour is ignored", () => {
  const row = paintedRow([{ t: "a", s: "sparkly bg:glitter" }], PLUM, TRUECOLOR);

  expect(row).toBe("a");
});

test("a 256-colour terminal gets the nearest palette colour", () => {
  const row = paintedRow([{ t: "a", s: "text" }], PLUM, { depth: "256" });

  expect(row).toMatch(/^\x1b\[38;5;\d+ma\x1b\[0m$/);
});

test("text that omp has styled keeps the box's background after each of its resets", () => {
  const row = paintedRow([{ t: "\x1b[1ma\x1b[0mb\x1b[49mc", s: "raw" }], PLUM, TRUECOLOR);

  expect(row).toBe(`${FILL_BG}\x1b[1ma${RESET}${FILL_BG}b\x1b[49m${FILL_BG}c${RESET}`);
});
