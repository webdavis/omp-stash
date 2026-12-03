import { parse } from "@babel/parser";

export type SourceImports = { specifiers: string[]; computed: number };

type Node = { type: string; [key: string]: unknown };

const declarations = new Set(["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration", "TSImportType"]);

function isNode(value: unknown): value is Node {
  return typeof (value as Node | null)?.type === "string";
}

function literalText(node: Node): string | undefined {
  if (node.type === "StringLiteral") return node.value as string;
  if (node.type !== "TemplateLiteral" || (node.expressions as Node[]).length > 0) return undefined;
  return (node.quasis as { value: { cooked: string } }[])[0]!.value.cooked;
}

export function readImports(source: string): SourceImports {
  const specifiers: string[] = [];
  let computed = 0;
  const visit = (node: Node) => {
    if (declarations.has(node.type) && isNode(node.source)) specifiers.push(node.source.value as string);
    if (node.type === "ImportExpression") {
      const specifier = literalText(node.source as Node);
      if (specifier === undefined) computed++;
      else specifiers.push(specifier);
    }
    for (const value of Object.values(node)) for (const child of [value].flat()) if (isNode(child)) visit(child);
  };
  const { program } = parse(source, { sourceType: "module", plugins: ["typescript"], attachComment: false });
  visit({ type: "File", program });
  return { specifiers, computed };
}
