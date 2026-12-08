const MENTION = /(?:^|\s)(@st:(\S*))$/;

export type Mention = { prefix: string; query: string };

export function mentionAt(line: string, col: number): Mention | undefined {
  const match = MENTION.exec(line.slice(0, col));
  return match ? { prefix: match[1]!, query: match[2]! } : undefined;
}
