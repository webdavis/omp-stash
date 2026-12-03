import { parse } from "@babel/parser";

export type SourceImports = { specifiers: string[]; computed: number; touchesProcess: boolean };

type Node = { type: string; [key: string]: unknown };

const declarations = new Set(["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration", "TSImportType"]);

function isNode(value: unknown): value is Node {
  return typeof (value as Node | null)?.type === "string";
}

function literalText(node: Node | undefined): string | undefined {
  if (node?.type === "StringLiteral") return node.value as string;
  if (node?.type !== "TemplateLiteral" || (node.expressions as Node[]).length > 0) return undefined;
  return (node.quasis as { value: { cooked: string } }[])[0]!.value.cooked;
}

function isRequireCall(node: Node): boolean {
  const callee = node.callee as Node | undefined;
  return node.type === "CallExpression" && callee?.type === "Identifier" && callee.name === "require";
}

export function readImports(source: string): SourceImports {
  const specifiers: string[] = [];
  let computed = 0;
  let touchesProcess = false;
  const visit = (node: Node, isName = false) => {
    if (!isName && node.type === "Identifier" && node.name === "process") touchesProcess = true;
    if (declarations.has(node.type) && isNode(node.source)) specifiers.push(node.source.value as string);
    if (node.type === "TSExternalModuleReference") specifiers.push((node.expression as Node).value as string);
    if (node.type === "ImportExpression" || isRequireCall(node)) {
      const argument = node.type === "ImportExpression" ? node.source : (node.arguments as Node[])[0];
      const specifier = literalText(argument as Node | undefined);
      if (specifier === undefined) computed++;
      else specifiers.push(specifier);
    }
    for (const [key, value] of Object.entries(node)) {
      for (const child of [value].flat()) {
        if (isNode(child)) visit(child, !node.computed && (key === "key" || key === "property"));
      }
    }
  };
  const { program } = parse(source, { sourceType: "module", plugins: ["typescript"], attachComment: false });
  visit({ type: "File", program });
  return { specifiers, computed, touchesProcess };
}
