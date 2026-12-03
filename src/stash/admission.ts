import type { Verdict } from "../draft/verdict.ts";

export interface Admission {
  check(text: string): Verdict;
}
