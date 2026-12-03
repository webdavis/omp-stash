export class ResolverSpy {
  readonly messages: string[] = [];

  realpath = (path: string): string => {
    this.messages.push(`realpath ${path}`);
    return "/real/work";
  };
}
