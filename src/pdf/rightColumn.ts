import { ANSWER_NO } from "../constants/answers.ts";
import { hasContent, isEmpty, orEmpty } from "../guards.ts";
import type { Ctx } from "../types/pdf.ts";
import {
  EDUCATION_ENTRY_GAP,
  POSITION_GAP,
  RIGHT_COLUMN,
  SECTION_GAP,
  WORK_ENTRY_GAP,
} from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import {
  drawBullet,
  drawEntryHeading,
  drawSectionTitle,
  gapToNext,
} from "./section.ts";
import { MUTED } from "./theme.ts";
import { drawWrapped, periodText, text } from "./text.ts";

const { x: RIGHT_X, width: RIGHT_WIDTH } = RIGHT_COLUMN;

const isNo = (value: unknown): boolean => value === ANSWER_NO;

function drawSummarySection(ctx: Ctx): void {
  const summary = text(ctx.resume.basics.summary);
  if (isEmpty(summary)) return;
  ensureSpace(ctx, 60);
  drawSectionTitle(ctx, ctx.strings.sections.profile, RIGHT_X, RIGHT_WIDTH);
  drawWrapped(ctx, summary, RIGHT_X, RIGHT_WIDTH, { size: 9.2 });
  ctx.y -= SECTION_GAP;
}

function drawWorkHeading(ctx: Ctx, job: Record<string, unknown>): void {
  drawEntryHeading(
    ctx,
    text(job.name),
    periodText(ctx, job.startDate, job.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
}

function drawWorkPosition(ctx: Ctx, position: string): void {
  if (isEmpty(position)) return;
  drawWrapped(ctx, position, RIGHT_X, RIGHT_WIDTH, {
    size: 9,
    font: ctx.fonts.italic,
    color: MUTED,
  });
  ctx.y -= POSITION_GAP;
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
  drawHighlights(ctx, orEmpty(job.highlights as string[] | undefined));
}

function drawWorkSection(ctx: Ctx): void {
  const work = orEmpty(ctx.resume.work);
  if (isEmpty(work)) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, ctx.strings.sections.work, RIGHT_X, RIGHT_WIDTH);
  for (const [index, job] of work.entries()) {
    drawWorkEntry(ctx, job);
    gapToNext(ctx, index, work.length, WORK_ENTRY_GAP);
  }
  ctx.y -= SECTION_GAP;
}

function drawEducationHeading(ctx: Ctx, study: Record<string, unknown>): void {
  drawEntryHeading(
    ctx,
    text(study.institution),
    periodText(ctx, study.startDate, study.endDate),
    RIGHT_X,
    RIGHT_WIDTH,
  );
}

function drawEducationArea(ctx: Ctx, study: Record<string, unknown>): void {
  const area = [text(study.studyType), text(study.area)].filter(hasContent)
    .join(" ");
  if (isEmpty(area)) return;
  drawWrapped(ctx, area, RIGHT_X, RIGHT_WIDTH, { size: 9, color: MUTED });
}

function drawEducationScore(ctx: Ctx, study: Record<string, unknown>): void {
  if (isEmpty(study.score)) return;
  drawWrapped(ctx, ctx.strings.grade(text(study.score)), RIGHT_X, RIGHT_WIDTH, {
    size: 8.5,
    color: MUTED,
  });
}

function drawNoDiploma(ctx: Ctx, study: Record<string, unknown>): void {
  const custom = study.custom as Record<string, unknown> | undefined;
  if (!isNo(custom?.diploma)) return;
  drawWrapped(ctx, ctx.strings.noDiploma, RIGHT_X, RIGHT_WIDTH, {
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
}

function drawEducationSection(ctx: Ctx): void {
  const education = orEmpty(ctx.resume.education);
  if (isEmpty(education)) return;
  ensureSpace(ctx, 40);
  drawSectionTitle(ctx, ctx.strings.sections.education, RIGHT_X, RIGHT_WIDTH);
  for (const [index, study] of education.entries()) {
    drawEducationEntry(ctx, study);
    gapToNext(ctx, index, education.length, EDUCATION_ENTRY_GAP);
  }
}

export function drawRightColumn(ctx: Ctx): void {
  drawSummarySection(ctx);
  drawWorkSection(ctx);
  drawEducationSection(ctx);
}
