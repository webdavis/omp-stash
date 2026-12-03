export type FakeContext = { name: string };

export class OmpShortcutSpy {
  constructor(readonly messages: string[]) {}

  handlers: ((context: FakeContext) => Promise<void> | void)[] = [];

  registerShortcut = (key: string, options: { handler: (context: FakeContext) => Promise<void> | void }): void => {
    this.messages.push(`registerShortcut ${key}`);
    this.handlers.push(options.handler);
  };

  remember = (context: FakeContext): void => {
    this.messages.push(`remember ${context.name}`);
  };
}
