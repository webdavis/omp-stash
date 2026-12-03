import { SyntaxKind } from "typescript/unstable/ast";
import { createScanner, tokenIsIdentifierOrKeyword } from "typescript/unstable/ast/scanner";

export type SourceImports = { specifiers: string[]; computed: number };

type Token = { kind: SyntaxKind; value: string; endsExpression: boolean };

const expressionEnds = new Set([
  SyntaxKind.NumericLiteral,
  SyntaxKind.BigIntLiteral,
  SyntaxKind.StringLiteral,
  SyntaxKind.NoSubstitutionTemplateLiteral,
  SyntaxKind.TemplateTail,
  SyntaxKind.RegularExpressionLiteral,
  SyntaxKind.CloseParenToken,
  SyntaxKind.CloseBracketToken,
  SyntaxKind.CloseBraceToken,
  SyntaxKind.ThisKeyword,
  SyntaxKind.SuperKeyword,
  SyntaxKind.TrueKeyword,
  SyntaxKind.FalseKeyword,
  SyntaxKind.NullKeyword,
  SyntaxKind.PlusPlusToken,
  SyntaxKind.MinusMinusToken,
]);

const clausePunctuation = new Set([
  SyntaxKind.OpenBraceToken,
  SyntaxKind.CloseBraceToken,
  SyntaxKind.CommaToken,
  SyntaxKind.AsteriskToken,
]);

function tokensOf(source: string): Token[] {
  const scanner = createScanner(true, undefined, source);
  const tokens: Token[] = [];
  const openBraces: boolean[] = [];
  for (let kind = scanner.scan(); kind !== SyntaxKind.EndOfFile; kind = scanner.scan()) {
    if ((kind === SyntaxKind.SlashToken || kind === SyntaxKind.SlashEqualsToken) && !tokens.at(-1)?.endsExpression) {
      kind = scanner.reScanSlashToken();
    }
    if (kind === SyntaxKind.CloseBraceToken && openBraces.pop()) kind = scanner.reScanTemplateToken(false);
    if (kind === SyntaxKind.OpenBraceToken || kind === SyntaxKind.TemplateHead || kind === SyntaxKind.TemplateMiddle) {
      openBraces.push(kind !== SyntaxKind.OpenBraceToken);
    }
    tokens.push({
      kind,
      value: scanner.getTokenValue(),
      endsExpression: scanner.isIdentifier() || expressionEnds.has(kind),
    });
  }
  return tokens;
}

export function readImports(source: string): SourceImports {
  const tokens = tokensOf(source);
  const kindAt = (i: number) => tokens[i]?.kind;
  const specifiers: string[] = [];
  let computed = 0;
  tokens.forEach((token, i) => {
    if (token.kind !== SyntaxKind.ImportKeyword && token.kind !== SyntaxKind.ExportKeyword) return;
    if (kindAt(i - 1) === SyntaxKind.DotToken || kindAt(i - 1) === SyntaxKind.QuestionDotToken) return;
    if (token.kind === SyntaxKind.ImportKeyword && kindAt(i + 1) === SyntaxKind.OpenParenToken) {
      const literal =
        kindAt(i + 2) === SyntaxKind.StringLiteral || kindAt(i + 2) === SyntaxKind.NoSubstitutionTemplateLiteral;
      if (literal && (kindAt(i + 3) === SyntaxKind.CloseParenToken || kindAt(i + 3) === SyntaxKind.CommaToken)) {
        specifiers.push(tokens[i + 2]!.value);
      } else {
        computed++;
      }
      return;
    }
    if (token.kind === SyntaxKind.ImportKeyword && kindAt(i + 1) === SyntaxKind.StringLiteral) {
      specifiers.push(tokens[i + 1]!.value);
      return;
    }
    for (let j = i + 1; j < tokens.length; j++) {
      if (kindAt(j) === SyntaxKind.FromKeyword && kindAt(j + 1) === SyntaxKind.StringLiteral) {
        specifiers.push(tokens[j + 1]!.value);
        return;
      }
      if (!tokenIsIdentifierOrKeyword(kindAt(j)!) && !clausePunctuation.has(kindAt(j)!)) return;
    }
  });
  return { specifiers, computed };
}
