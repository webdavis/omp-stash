export class FilesSpy {
  readonly messages: string[] = [];
  failure: Error | undefined;

  createFile = (path: string, mode: number): void => {
    this.messages.push(`createFile ${path} mode ${mode}`);
    if (this.failure) throw this.failure;
  };
}
