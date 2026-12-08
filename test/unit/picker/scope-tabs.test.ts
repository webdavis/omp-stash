import { expect, test } from "bun:test";
import { scopeTabsOf } from "../../../src/picker/scope-tabs.ts";

const SCOPES = [
  { scope: "path", count: 5 },
  { scope: "project", count: 6 },
  { scope: "all", count: 9 },
] as const;

test("the scopes show as tabs with their counts, the current one on the purple", () => {
  const tabs = scopeTabsOf([...SCOPES], "project");

  expect(tabs).toEqual([
    { t: " This folder 5 ", s: "tabOffText bg:tabOff" },
    { t: " " },
    { t: " This project 6 ", s: "tabOnText bg:tabOn" },
    { t: " " },
    { t: " Everywhere 9 ", s: "tabOffText bg:tabOff" },
  ]);
});
