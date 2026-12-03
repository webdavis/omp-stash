export class DiskSpy {
  readonly messages: string[] = [];

  constructor(private readonly found: { dev: number; ino: number } | undefined) {}

  status = (path: string) => {
    this.messages.push(`status ${path}`);
    return this.found;
  };
}
