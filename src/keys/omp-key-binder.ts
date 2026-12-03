import type { KeyId } from "@oh-my-pi/pi-coding-agent";
import type { KeyAction } from "./key-action.ts";
import type { KeyBinder } from "./key-binder.ts";

export class OmpKeyBinder<Context> implements KeyBinder {
  constructor(
    private readonly register: (key: KeyId, options: { handler: (context: Context) => Promise<void> | void }) => void,
    private readonly remember: (context: Context) => void,
  ) {}

  bind(key: string, action: KeyAction): void {
    this.register(key as KeyId, {
      handler: async (context) => {
        this.remember(context);
        await action.run();
      },
    });
  }
}
