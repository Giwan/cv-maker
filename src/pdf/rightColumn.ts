import { isNo } from "../answer-flags.ts";
import { FONT_ROLE } from "../constants/pdf.ts";
import { hasContent, isEmpty, orEmpty } from "../guards.ts";
import type { Ctx } from "../types/pdf.ts";
import {
  EDUCATION_ENTRY_GAP,
  KEEP_TOGETHER,
  mainColumn,
  POSITION_GAP,
  SECTION_GAP,
  WORK_ENTRY_GAP,
} from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import { fieldsOf } from "./resume-fields.ts";
import {
  drawBullet,
  drawEntryHeading,
  drawSectionTitle,
  gapToNext,
} from "./section.ts";
import { drawWrapped } from "./text-draw.ts";
import { periodText, text } from "./text.ts";

const rightX = (ctx: Ctx): number => mainColumn(ctx.theme).x;

const rightWidth = (ctx: Ctx): number => mainColumn(ctx.theme).width;

function drawSummarySection(ctx: Ctx): void {
  const summary = text(ctx.resume.basics.summary);
  if (isEmpty(summary)) return;
  ensureSpace(ctx, KEEP_TOGETHER.summary);
  drawSectionTitle(
    ctx,
    ctx.strings.sections.profile,
    rightX(ctx),
    rightWidth(ctx),
  );
  drawWrapped(ctx, summary, rightX(ctx), rightWidth(ctx), { size: 9.2 });
  ctx.y -= SECTION_GAP;
}

function drawWorkHeading(ctx: Ctx, job: Record<string, unknown>): void {
  drawEntryHeading(
    ctx,
    text(job.name),
    periodText(ctx, job.startDate, job.endDate),
    rightX(ctx),
    rightWidth(ctx),
  );
}

function drawWorkPosition(ctx: Ctx, position: string): void {
  if (isEmpty(position)) return;
  drawWrapped(ctx, position, rightX(ctx), rightWidth(ctx), {
    font: FONT_ROLE.italic,
    color: ctx.theme.palette.muted,
  });
  ctx.y -= POSITION_GAP;
}

function drawHighlights(ctx: Ctx, highlights: string[]): void {
  for (const highlight of highlights) {
    ensureSpace(ctx, KEEP_TOGETHER.bullet);
    drawBullet(ctx, text(highlight), rightX(ctx), rightWidth(ctx));
  }
}

function drawWorkEntry(ctx: Ctx, job: Record<string, unknown>): void {
  ensureSpace(ctx, KEEP_TOGETHER.workEntry);
  drawWorkHeading(ctx, job);
  drawWorkPosition(ctx, text(job.position));
  drawHighlights(ctx, orEmpty(job.highlights as string[] | undefined));
}

function drawWorkSection(ctx: Ctx): void {
  const work = orEmpty(ctx.resume.work);
  if (isEmpty(work)) return;
  ensureSpace(ctx, KEEP_TOGETHER.sectionStart);
  drawSectionTitle(
    ctx,
    ctx.strings.sections.work,
    rightX(ctx),
    rightWidth(ctx),
  );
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
    rightX(ctx),
    rightWidth(ctx),
  );
}

function drawEducationArea(ctx: Ctx, study: Record<string, unknown>): void {
  const area = [text(study.studyType), text(study.area)].filter(hasContent)
    .join(" ");
  if (isEmpty(area)) return;
  drawWrapped(ctx, area, rightX(ctx), rightWidth(ctx), {
    color: ctx.theme.palette.muted,
  });
}

function drawEducationScore(ctx: Ctx, study: Record<string, unknown>): void {
  if (isEmpty(study.score)) return;
  drawWrapped(
    ctx,
    ctx.strings.grade(text(study.score)),
    rightX(ctx),
    rightWidth(ctx),
    {
      size: 8.5,
      color: ctx.theme.palette.muted,
    },
  );
}

function drawNoDiploma(ctx: Ctx, study: Record<string, unknown>): void {
  const custom = fieldsOf(study.custom);
  if (!isNo(custom.diploma)) return;
  drawWrapped(ctx, ctx.strings.noDiploma, rightX(ctx), rightWidth(ctx), {
    size: 8.5,
    color: ctx.theme.palette.muted,
  });
}

function drawEducationEntry(ctx: Ctx, study: Record<string, unknown>): void {
  ensureSpace(ctx, KEEP_TOGETHER.educationEntry);
  drawEducationHeading(ctx, study);
  drawEducationArea(ctx, study);
  drawEducationScore(ctx, study);
  drawNoDiploma(ctx, study);
}

function drawEducationSection(ctx: Ctx): void {
  const education = orEmpty(ctx.resume.education);
  if (isEmpty(education)) return;
  ensureSpace(ctx, KEEP_TOGETHER.sectionStart);
  drawSectionTitle(
    ctx,
    ctx.strings.sections.education,
    rightX(ctx),
    rightWidth(ctx),
  );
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
