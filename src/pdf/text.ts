/**
 * Teksthelpers voor de PDF-renderer: waarden omzetten naar tekst, datums
 * formatteren, regels afbreken en tekst tekenen.
 */

import type { PDFFont } from "pdf-lib";
import type { Ctx, WrapOptions } from "../types/pdf.ts";
import { INK, MUTED } from "./theme.ts";

/** Zet een onbekende waarde om naar tekst; `null` en `undefined` worden leeg. */
export function text(value: unknown): string {
  if (value === undefined || value === null) return "";
  return String(value);
}

/** "2022-05" → "2022-05"; een volledige datum wordt tot maand ingekort. */
export function formatDate(value: unknown): string {
  const raw = text(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  return match ? `${match[1]}-${match[2]}` : raw;
}

/**
 * "2020 – heden" als er geen einddatum is. Zonder startdatum blijft het leeg:
 * een lege periode is geen "heden".
 */
export function periodText(start: unknown, end: unknown): string {
  const from = formatDate(start);
  const to = formatDate(end);
  if (!from) return to;
  if (!to) return `${from} – heden`;
  return `${from} – ${to}`;
}

/** Breekt een tekst af op de opgegeven breedte. */
export function wrap(
  value: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const words = value.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Tekent een tekst afgebroken over meerdere regels en schuift de cursor op. */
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

/** Rechts uitgelijnde meta-tekst (bijv. een periode) op de huidige regel. */
export function drawRightAligned(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  if (!value) return;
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
