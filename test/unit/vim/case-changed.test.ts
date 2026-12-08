import { expect, test } from "bun:test";
import { caseChanged } from "../../../src/vim/case-changed.ts";
import { draftOf, editOf } from "../../helpers/vim-edits.ts";

test("~ toggles the case of each character in the range", () => {
  const next = caseChanged(editOf("Retry loop", 0), {
    kind: "case",
    from: { line: 0, col: 0 },
    to: { line: 0, col: 5 },
    linewise: false,
    mode: "toggle",
  });

  expect(draftOf(next)).toEqual({ text: "rETRY loop", cursor: 0 });
  expect(next.revised).toBe(true);
});

test("gU across lines upper-cases from the start to the end of the range", () => {
  const next = caseChanged(editOf("retry\nthe loop", 0), {
    kind: "case",
    from: { line: 0, col: 2 },
    to: { line: 1, col: 3 },
    linewise: false,
    mode: "upper",
  });

  expect(draftOf(next).text).toBe("reTRY\nTHE loop");
});

test("gu on whole lines lower-cases them", () => {
  const next = caseChanged(editOf("RETRY\nLOOP", 0), {
    kind: "case",
    from: { line: 0, col: 3 },
    to: { line: 0, col: 3 },
    linewise: true,
    mode: "lower",
  });

  expect(draftOf(next).text).toBe("retry\nLOOP");
});

test("a case change that changes no character is no change", () => {
  const edit = editOf("123", 0);

  expect(
    caseChanged(edit, {
      kind: "case",
      from: { line: 0, col: 0 },
      to: { line: 0, col: 3 },
      linewise: false,
      mode: "upper",
    }),
  ).toBe(edit);
});
