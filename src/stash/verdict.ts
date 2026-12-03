export type Refusal = "chip" | "too long";
export type Verdict = { admitted: true } | { admitted: false; reason: Refusal };
