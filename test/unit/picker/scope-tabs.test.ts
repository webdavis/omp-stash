import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { scopeTabPlacesOf, scopeTabsOf } from "../../../src/picker/scope-tabs.ts";

const SCOPES = [
  { scope: "path", count: 5 },
  { scope: "project", count: 6 },
  { scope: "all", count: 9 },
] as const;
const CUTTER = new MeasuredTextCutter(Bun.stringWidth);

test("the scopes show as tabs with their counts, the current one on the purple", () => {
  const tabs = scopeTabsOf([...SCOPES], "project", "unicode", Infinity, CUTTER);

  expect(tabs).toEqual([
    { t: " This folder 5 ", s: "tabOffText bg:tabOff" },
    { t: " " },
    { t: " This project 6 ", s: "tabOnText bg:tabOn" },
    { t: " " },
    { t: " Everywhere 9 ", s: "tabOffText bg:tabOff" },
  ]);
});

test("with the nerd icon set each tab gets round caps in its own colour", () => {
  const tabs = scopeTabsOf([SCOPES[0], SCOPES[2]], "path", "nerd", Infinity, CUTTER);

  expect(tabs).toEqual([
    { t: "\ue0b6", s: "tabOn bg:fill" },
    { t: "This folder 5", s: "tabOnText bg:tabOn" },
    { t: "\ue0b4", s: "tabOn bg:fill" },
    { t: " " },
    { t: "\ue0b6", s: "tabOff bg:fill" },
    { t: "Everywhere 9", s: "tabOffText bg:tabOff" },
    { t: "\ue0b4", s: "tabOff bg:fill" },
  ]);
});

test("each tab's place is where its first cell and its width lie in the tabs row", () => {
  const places = scopeTabPlacesOf([...SCOPES], "unicode", Infinity, CUTTER);

  expect(places).toEqual([
    { scope: "path", left: 0, width: 15 },
    { scope: "project", left: 16, width: 16 },
    { scope: "all", left: 33, width: 14 },
  ]);
});
