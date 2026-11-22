import { ANSWER_NO } from "../constants/answers.ts";
import type { Ctx } from "../types/pdf.ts";
import { RIGHT_COLUMN } from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import { drawBullet, drawEntryHeading, drawSectionTitle } from "./section.ts";
import { MUTED } from "./theme.ts";
import { drawWrapped, periodText, text } from "./text.ts";

const { x: RIGHT_X, width: RIGHT_WIDTH } = RIGHT_COLUMN;

const isNo = (value: unknown): boolean => value === ANSWER_NO;

function drawSummarySection(ctx: Ctx): void {
  const summary = text(ctx.resume.basics.summary);
  if (!summary) return;
  ensureSpace(ctx, 60);
  drawSectionTitle(ctx, "Profiel", RIGHT_X, RIGHT_WIDTH);
  drawWrapped(ctx, summary, RIGHT_X, RIGHT_WIDTH, { size: 9.2 });
  ctx.y -= 10;
}

function drawWorkHeading(ctx: Ctx, job: Record<string, unknown>): void {
  drawEntryHeading(
    ctx,
    text(job.name),
    periodText(job.startDate, job.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
}

function drawWorkPosition(ctx: Ctx, position: string): void {
  if (!position) return;
  drawWrapped(ctx, position, RIGHT_X, RIGHT_WIDTH, {
    size: 9,
    font: ctx.fonts.italic,
    color: MUTED,
  });
}

function drawHighlights(ctx: Ctx, highlights: string[]): void {
  for (const highlight of highlights) {
    ensureSpace(ctx, 16);
    drawBullet(ctx, text(highlight), RIGHT_X, RIGHT_WIDTH);
  }
}

function drawWorkEntry(ctx: Ctx, job: Record<string, unknown>): void {
  ensureSpace(ctx, 70);
  drawWorkHeading(ctx, job);
  drawWorkPosition(ctx, text(job.position));
  drawHighlights(ctx, (job.highlights ?? []) as string[]);
  ctx.y -= 12;
}

function drawWorkSection(ctx: Ctx): void {
  const work = ctx.resume.work ?? [];
  if (work.length === 0) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, "Werkervaring", RIGHT_X, RIGHT_WIDTH);
  for (const job of work) drawWorkEntry(ctx, job);
}

function drawEducationHeading(ctx: Ctx, study: Record<string, unknown>): void {
  drawEntryHeading(
    ctx,
    text(study.institution),
    periodText(study.startDate, study.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
}

function drawEducationArea(ctx: Ctx, study: Record<string, unknown>): void {
  const area = [text(study.studyType), text(study.area)].filter(Boolean).join(
    " ",
  );
  if (!area) return;
  drawWrapped(ctx, area, RIGHT_X, RIGHT_WIDTH, { size: 9, color: MUTED });
}

function drawEducationScore(ctx: Ctx, study: Record<string, unknown>): void {
  if (!study.score) return;
  drawWrapped(ctx, `Cijfer: ${text(study.score)}`, RIGHT_X, RIGHT_WIDTH, {
    size: 8.5,
    color: MUTED,
  });
}

function drawNoDiploma(ctx: Ctx, study: Record<string, unknown>): void {
  const custom = study.custom as Record<string, unknown> | undefined;
  if (!isNo(custom?.diploma)) return;
  drawWrapped(ctx, "Geen diploma", RIGHT_X, RIGHT_WIDTH, {
    size: 8.5,
    color: MUTED,
  });
}

function drawEducationEntry(ctx: Ctx, study: Record<string, unknown>): void {
  ensureSpace(ctx, 55);
  drawEducationHeading(ctx, study);
  drawEducationArea(ctx, study);
  drawEducationScore(ctx, study);
  drawNoDiploma(ctx, study);
  ctx.y -= 12;
}

function drawEducationSection(ctx: Ctx): void {
  const education = ctx.resume.education ?? [];
  if (education.length === 0) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, "Opleiding", RIGHT_X, RIGHT_WIDTH);
  for (const study of education) drawEducationEntry(ctx, study);
}

export function drawRightColumn(ctx: Ctx): void {
  drawSummarySection(ctx);
  drawWorkSection(ctx);
  drawEducationSection(ctx);
}
