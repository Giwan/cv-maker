import { ANSWER_YES } from "../constants/answers.ts";
import { hasContent, isEmpty, orEmpty } from "../guards.ts";
import type { Ctx } from "../types/pdf.ts";
import {
  CERTIFICATE_ITEM_GAP,
  CONTACT_ITEM_GAP,
  ITEM_GAP,
  LEFT_COLUMN,
  SIDEBAR_SECTION_GAP,
} from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import { drawBullet, drawSectionTitle, gapToNext } from "./section.ts";
import { LINE, MUTED, NAVY, SIDEBAR_RULE } from "./theme.ts";
import { drawWrapped, formatDate, text } from "./text.ts";

const { x: LEFT_X, width: LEFT_WIDTH } = LEFT_COLUMN;

const isYes = (value: unknown): boolean => value === ANSWER_YES;

function driversLicenseLine(ctx: Ctx): string | null {
  const basics = ctx.resume.basics;
  const custom = basics.custom as Record<string, unknown> | undefined;
  if (!isYes(custom?.driversLicense)) return null;
  const details = text(custom?.driversLicenseDetails).trim();
  return hasContent(details)
    ? ctx.strings.driversLicenseDetails(details)
    : ctx.strings.driversLicense;
}

function contactLines(ctx: Ctx): string[] {
  const basics = ctx.resume.basics;
  const location = basics.location as Record<string, unknown> | undefined;
  return [
    basics.phone,
    basics.email,
    location?.city,
    basics.url,
    driversLicenseLine(ctx),
  ]
    .filter(hasContent)
    .map(text);
}

function drawContactSection(ctx: Ctx): void {
  const lines = contactLines(ctx);
  if (isEmpty(lines)) return;
  drawSectionTitle(ctx, ctx.strings.sections.contact, LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const [index, line] of lines.entries()) {
    drawWrapped(ctx, line, LEFT_X, LEFT_WIDTH, { size: 9 });
    gapToNext(ctx, index, lines.length, CONTACT_ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawSkillsSection(ctx: Ctx): void {
  const skills = orEmpty(ctx.resume.skills);
  if (isEmpty(skills)) return;
  drawSectionTitle(ctx, ctx.strings.sections.skills, LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const [index, skill] of skills.entries()) {
    ensureSpace(ctx, 16);
    drawBullet(ctx, text(skill.name), LEFT_X, LEFT_WIDTH);
    gapToNext(ctx, index, skills.length, ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawLevelDots(ctx: Ctx, level: number, y: number): void {
  for (let index = 0; index < 5; index++) {
    ctx.page.drawCircle({
      x: LEFT_X + LEFT_WIDTH - 10 - (4 - index) * 11,
      y,
      size: 2.6,
      color: index < level ? NAVY : LINE,
    });
  }
}

function drawLanguage(ctx: Ctx, language: Record<string, unknown>): void {
  ensureSpace(ctx, 18);
  const baseline = ctx.y;
  drawWrapped(ctx, text(language.language), LEFT_X, LEFT_WIDTH, { size: 9 });
  const custom = language.custom as Record<string, unknown> | undefined;
  drawLevelDots(ctx, Number(custom?.level ?? 0), baseline + 3);
}

function drawLanguagesSection(ctx: Ctx): void {
  const languages = orEmpty(ctx.resume.languages);
  if (isEmpty(languages)) return;
  drawSectionTitle(ctx, ctx.strings.sections.languages, LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const [index, language] of languages.entries()) {
    drawLanguage(ctx, language);
    gapToNext(ctx, index, languages.length, ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawCertificate(ctx: Ctx, certificate: Record<string, unknown>): void {
  ensureSpace(ctx, 16);
  drawWrapped(ctx, text(certificate.name), LEFT_X, LEFT_WIDTH, {
    size: 9,
    font: ctx.fonts.bold,
  });
  const meta = [text(certificate.issuer), formatDate(certificate.date)]
    .filter(hasContent)
    .join(" · ");
  if (hasContent(meta)) {
    drawWrapped(ctx, meta, LEFT_X, LEFT_WIDTH, { size: 8, color: MUTED });
  }
}

function drawCertificatesSection(ctx: Ctx): void {
  const certificates = orEmpty(ctx.resume.certificates);
  if (isEmpty(certificates)) return;
  drawSectionTitle(
    ctx,
    ctx.strings.sections.certificates,
    LEFT_X,
    LEFT_WIDTH,
    { ruleColor: SIDEBAR_RULE },
  );
  for (const [index, certificate] of certificates.entries()) {
    drawCertificate(ctx, certificate);
    gapToNext(ctx, index, certificates.length, CERTIFICATE_ITEM_GAP);
  }
}

export function drawLeftColumn(ctx: Ctx): void {
  drawContactSection(ctx);
  drawSkillsSection(ctx);
  drawLanguagesSection(ctx);
  drawCertificatesSection(ctx);
}
