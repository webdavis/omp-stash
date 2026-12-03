import type { Admission } from "../../src/stash/admission.ts";
import type { Verdict } from "../../src/stash/verdict.ts";

export class AdmissionStub implements Admission {
  constructor(private readonly verdict: Verdict) {}

  check(): Verdict {
    return this.verdict;
  }
}
