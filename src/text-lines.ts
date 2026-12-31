import { hasContent } from "./guards.ts";

const LINE_BREAK = "\n";

export function splitLines(text: string): string[] {
  return text.split(LINE_BREAK);
}

export function joinLines(lines: string[]): string {
  return lines.join(LINE_BREAK);
}

export function newlineTerminatedText(lines: string[]): string {
  return `${joinLines(lines)}${LINE_BREAK}`;
}

export function contentLines(text: string): string[] {
  return splitLines(text).map((line) => line.trim()).filter(hasContent);
}

export function appendTextLine(text: string, line: string): string {
  const current = text.trim();
  return hasContent(current) ? joinLines([current, line]) : line;
}
