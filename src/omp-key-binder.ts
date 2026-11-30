import type { KeyId } from "@oh-my-pi/pi-coding-agent";

export class OmpKeyBinder<Context> {
  constructor(
    private readonly register: (key: KeyId, options: { handler: (context: Context) => Promise<void> | void }) => void,
    private readonly remember: (context: Context) => void,
  ) {}
}
