export type Suspend = <R>(run: () => Promise<R>) => Promise<R>;

export interface ExternalEditor {
  edit(texts: string[], suspend: Suspend): Promise<(string | undefined)[] | "no editor">;
}
