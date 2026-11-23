import type { PDFFont } from "pdf-lib";
import { hasContent, isEmpty, isPresent } from "../guards.ts";
import type { Ctx, WrapOptions } from "../types/pdf.ts";
import { INK, MUTED } from "./theme.ts";

export function text(value: unknown): string {
  if (!isPresent(value)) return "";
  return String(value);
}

export function formatDate(value: unknown): string {
  const raw = text(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  return match ? `${match[1]}-${match[2]}` : raw;
}

import { PRESENT } from "../constants/answers.ts";

export function periodText(start: unknown, end: unknown): string {
  const from = formatDate(start);
  const to = formatDate(end);
  if (isEmpty(from)) return to;
  if (isEmpty(to)) return `${from} – ${PRESENT}`;
  return `${from} – ${to}`;
}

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

export function drawWrapped(
  ctx: Ctx,
  value: string,
  x: number,
  maxWidth: number,
  options: WrapOptions = {},
): void {
  const size = options.size ?? 9;
  const font = options.font ?? ctx.fonts.regular;
  const color = options.color ?? INK;
  const lineHeight = options.lineHeight ?? size * 1.42;
  for (const line of wrap(value, font, size, maxWidth)) {
    ctx.page.drawText(line, { x, y: ctx.y, size, font, color });
    ctx.y -= lineHeight;
  }
}

export function drawRightAligned(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  if (isEmpty(value)) return;
  const size = 8;
  const textWidth = ctx.fonts.regular.widthOfTextAtSize(value, size);
  ctx.page.drawText(value, {
    x: x + width - textWidth,
    y: ctx.y + 1,
    size,
    font: ctx.fonts.regular,
    color: MUTED,
  });
}
