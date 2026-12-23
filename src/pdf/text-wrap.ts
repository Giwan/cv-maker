import type { PDFFont } from "pdf-lib";
import { hasContent } from "../guards.ts";

function wordsOf(value: string): string[] {
  return value.replace(/\s+/g, " ").trim().split(" ");
}

function joinWord(line: string, word: string): string {
  return hasContent(line) ? `${line} ${word}` : word;
}

function fitsWidth(
  value: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): boolean {
  return font.widthOfTextAtSize(value, size) <= maxWidth;
}

export function wrap(
  value: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of wordsOf(value)) {
    const candidate = joinWord(line, word);
    if (fitsWidth(candidate, font, size, maxWidth)) {
      line = candidate;
      continue;
    }
    if (hasContent(line)) lines.push(line);
    line = word;
  }
  if (hasContent(line)) lines.push(line);
  return lines;
}
