export class OmpAgentSpy {
  readonly messages: string[] = [];

  constructor(
    private readonly kind: "main" | "sub",
    private readonly hasUI: boolean,
  ) {}

  context = () => {
    this.messages.push("context");
    return { agent: { kind: this.kind }, hasUI: this.hasUI };
  };
}
