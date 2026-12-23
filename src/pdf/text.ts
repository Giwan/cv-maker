import { isEmpty, isPresent } from "../guards.ts";
import type { Ctx } from "../types/pdf.ts";

export function text(value: unknown): string {
  if (!isPresent(value)) return "";
  return String(value);
}

export function formatDate(value: unknown): string {
  const raw = text(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  return match ? `${match[1]}-${match[2]}` : raw;
}

export function periodText(ctx: Ctx, start: unknown, end: unknown): string {
  const from = formatDate(start);
  const to = formatDate(end);
  if (isEmpty(from)) return to;
  if (isEmpty(to)) return `${from} – ${ctx.strings.present}`;
  return `${from} – ${to}`;
}
