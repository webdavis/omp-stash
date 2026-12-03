export function folderNameOf(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}
