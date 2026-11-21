/**
 * De rechterkolom: profiel, werkervaring en opleiding. Alles tekent binnen het
 * tekstvak naast de grijze zijbalk.
 */

import type { Ctx } from "../types/pdf.ts";
import { RIGHT_COLUMN } from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import { drawBullet, drawEntryHeading, drawSectionTitle } from "./section.ts";
import { MUTED } from "./theme.ts";
import { drawWrapped, periodText, text } from "./text.ts";

const { x: RIGHT_X, width: RIGHT_WIDTH } = RIGHT_COLUMN;

function drawSummarySection(ctx: Ctx): void {
  const summary = text(ctx.resume.basics.summary);
  if (!summary) return;
  ensureSpace(ctx, 60);
  drawSectionTitle(ctx, "Profiel", RIGHT_X, RIGHT_WIDTH);
  drawWrapped(ctx, summary, RIGHT_X, RIGHT_WIDTH, { size: 9.2 });
  ctx.y -= 10;
}

function drawWorkEntry(ctx: Ctx, job: Record<string, unknown>): void {
  ensureSpace(ctx, 70);
  drawEntryHeading(
    ctx,
    text(job.name),
    periodText(job.startDate, job.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
  const position = text(job.position);
  if (position) {
    drawWrapped(ctx, position, RIGHT_X, RIGHT_WIDTH, {
      size: 9,
      font: ctx.fonts.italic,
      color: MUTED,
    });
  }
  for (const highlight of (job.highlights ?? []) as string[]) {
    ensureSpace(ctx, 16);
    drawBullet(ctx, text(highlight), RIGHT_X, RIGHT_WIDTH);
  }
  ctx.y -= 12;
}

function drawWorkSection(ctx: Ctx): void {
  const work = ctx.resume.work ?? [];
  if (work.length === 0) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, "Werkervaring", RIGHT_X, RIGHT_WIDTH);
  for (const job of work) drawWorkEntry(ctx, job);
}

function drawEducationEntry(ctx: Ctx, study: Record<string, unknown>): void {
  ensureSpace(ctx, 55);
  drawEntryHeading(
    ctx,
    text(study.institution),
    periodText(study.startDate, study.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
  const area = [text(study.studyType), text(study.area)]
    .filter(Boolean)
    .join(" ");
  if (area) {
    drawWrapped(ctx, area, RIGHT_X, RIGHT_WIDTH, { size: 9, color: MUTED });
  }
  if (study.score) {
    drawWrapped(ctx, `Cijfer: ${text(study.score)}`, RIGHT_X, RIGHT_WIDTH, {
      size: 8.5,
      color: MUTED,
    });
  }
  const custom = study.custom as Record<string, unknown> | undefined;
  if (custom?.diploma === "Nee") {
    drawWrapped(ctx, "Geen diploma", RIGHT_X, RIGHT_WIDTH, {
      size: 8.5,
      color: MUTED,
    });
  }
  ctx.y -= 12;
}

function drawEducationSection(ctx: Ctx): void {
  const education = ctx.resume.education ?? [];
  if (education.length === 0) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, "Opleiding", RIGHT_X, RIGHT_WIDTH);
  for (const study of education) drawEducationEntry(ctx, study);
}

/** Tekent de drie secties van de rechterkolom, van boven naar beneden. */
export function drawRightColumn(ctx: Ctx): void {
  drawSummarySection(ctx);
  drawWorkSection(ctx);
  drawEducationSection(ctx);
}
