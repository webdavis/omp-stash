export class FoldersSpy {
  readonly messages: string[] = [];

  makeFolder = (path: string, options: { recursive: true; mode: number }): void => {
    this.messages.push(`makeFolder ${path} recursive ${options.recursive} mode ${options.mode}`);
  };
}
