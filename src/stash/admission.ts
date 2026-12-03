import type { Verdict } from "./verdict.ts";

export interface Admission {
  check(text: string): Verdict;
}
