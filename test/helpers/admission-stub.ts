import type { Admission } from "../../src/admission.ts";
import type { Verdict } from "../../src/verdict.ts";

export class AdmissionStub implements Admission {
  constructor(private readonly verdict: Verdict) {}

  check(): Verdict {
    return this.verdict;
  }
}
