export class OmpSessionSpy {
  readonly messages: string[] = [];

  constructor(
    private readonly folder: string,
    private readonly session: string,
  ) {}

  context = () => {
    this.messages.push("context");
    return { cwd: this.folder, sessionManager: { getSessionId: () => this.session } };
  };
}
