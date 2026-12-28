const MOST_MARKS = 20;

export function filterMarksOf(text: string, query: string): string[] {
  const words = query.split(/\s+/).filter((word) => word !== "");
  const runs = words.flatMap((word) => text.match(new RegExp(RegExp.escape(word), "gi")) ?? []);
  return [...new Set(runs)].slice(0, MOST_MARKS);
}
