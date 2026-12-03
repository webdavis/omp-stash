export function homePathLabelOf(path: string, home: string | undefined): string {
  if (!home) return path;
  if (path === home || path.startsWith(`${home}/`)) return `~${path.slice(home.length)}`;
  return path;
}
