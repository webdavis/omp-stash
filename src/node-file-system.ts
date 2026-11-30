export class NodeFileSystem {
  constructor(
    private readonly folder: (path: string, options: { recursive: true; mode: number }) => unknown,
    private readonly file: (path: string, mode: number) => void,
  ) {}
}
