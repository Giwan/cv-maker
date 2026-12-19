import ts from "typescript";
import type { SourceFile, Violation } from "../src/types/conventions.ts";

const DECISION_OPERATORS = new Set([
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
]);

function unwrap(node: ts.Node): ts.Node {
  return ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;
}

function isFunctionValue(node: ts.Node): boolean {
  return ts.isArrowFunction(node) || ts.isFunctionExpression(node);
}

function attributeViolation(
  attribute: ts.JsxAttribute,
): "jsx-handler" | "jsx-prop" | undefined {
  const value = attribute.initializer;
  if (!value || !ts.isJsxExpression(value) || !value.expression) return;
  const expression = unwrap(value.expression);
  if (isFunctionValue(expression)) return "jsx-handler";
  if (ts.isConditionalExpression(expression)) return "jsx-prop";
  if (
    ts.isBinaryExpression(expression) &&
    DECISION_OPERATORS.has(expression.operatorToken.kind)
  ) {
    return "jsx-prop";
  }
}

function rendersMarkup(node: ts.Node): boolean {
  if (
    ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) ||
    ts.isJsxFragment(node)
  ) {
    return true;
  }
  return ts.forEachChild(node, rendersMarkup) ?? false;
}

function isNamedItem(node: ts.Node): boolean {
  return ts.isJsxSelfClosingElement(node) &&
    /^[A-Z]/.test(node.tagName.getText());
}

function mapViolation(call: ts.CallExpression): "jsx-map" | undefined {
  const method = call.expression;
  if (!ts.isPropertyAccessExpression(method) || method.name.text !== "map") {
    return;
  }
  const [callback] = call.arguments;
  if (
    !callback ||
    !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))
  ) {
    return;
  }
  const body = unwrap(callback.body);
  if (!isNamedItem(body) && rendersMarkup(body)) return "jsx-map";
}

function parse(file: string, text: string): ts.SourceFile {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const diagnostics =
    (source as ts.SourceFile & { parseDiagnostics: ts.Diagnostic[] })
      .parseDiagnostics;
  const [error] = diagnostics;
  if (error) {
    const { line, character } = source.getLineAndCharacterOfPosition(
      error.start ?? 0,
    );
    throw new Error(
      `${file}:${line + 1}:${character + 1}: ${
        ts.flattenDiagnosticMessageText(error.messageText, " ")
      }`,
    );
  }
  return source;
}

function lineText(source: ts.SourceFile, position: number): string {
  const { line } = source.getLineAndCharacterOfPosition(position);
  return source.getFullText().split("\n")[line].trim();
}

function jsxFileViolations(file: SourceFile): Violation[] {
  const source = parse(file.path, file.text);
  const violations: Violation[] = [];
  const visit = (node: ts.Node): void => {
    let rule: string | undefined;
    if (ts.isJsxAttribute(node)) rule = attributeViolation(node);
    if (ts.isCallExpression(node)) rule = mapViolation(node);
    if (rule) {
      violations.push({
        path: file.path,
        line: source.getLineAndCharacterOfPosition(node.getStart(source))
          .line + 1,
        text: lineText(source, node.getStart(source)),
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return violations;
}

export function findJsxViolations(files: SourceFile[]): Violation[] {
  return files
    .filter((file) => /\.[jt]sx$/.test(file.path))
    .flatMap(jsxFileViolations);
}
