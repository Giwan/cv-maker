import { isYes } from "../answer-flags.ts";
import { FONT_ROLE } from "../constants/pdf.ts";
import { hasContent, isEmpty, orEmpty } from "../guards.ts";
import type { Ctx } from "../types/pdf.ts";
import {
  CERTIFICATE_ITEM_GAP,
  CONTACT_ITEM_GAP,
  ITEM_GAP,
  KEEP_TOGETHER,
  SIDEBAR_SECTION_GAP,
  sidebarColumn,
} from "./layout.ts";
import { drawSpecs } from "./draw.ts";
import { levelDots } from "./level-dots.ts";
import { ensureSpace } from "./pagination.ts";
import { fieldsOf } from "./resume-fields.ts";
import { drawBullet, drawSectionTitle, gapToNext } from "./section.ts";
import { drawWrapped } from "./text-draw.ts";
import { formatDate, text } from "./text.ts";

const leftX = (ctx: Ctx): number => sidebarColumn(ctx.theme).x;

const leftWidth = (ctx: Ctx): number => sidebarColumn(ctx.theme).width;

function sidebarTitleOptions(ctx: Ctx) {
  return { ruleColor: ctx.theme.palette.sidebarRule };
}

function driversLicenseLine(ctx: Ctx): string | null {
  const basics = ctx.resume.basics;
  const custom = fieldsOf(basics.custom);
  const details = text(custom.driversLicenseDetails).trim();
  if (hasContent(details)) return ctx.strings.driversLicenseDetails(details);
  if (!isYes(custom.driversLicense)) return null;
  return ctx.strings.driversLicense;
}

function contactLines(ctx: Ctx): string[] {
  const basics = ctx.resume.basics;
  const location = fieldsOf(basics.location);
  return [
    basics.phone,
    basics.email,
    location.city,
    basics.url,
    driversLicenseLine(ctx),
  ]
    .filter(hasContent)
    .map(text);
}

function drawContactSection(ctx: Ctx): void {
  const lines = contactLines(ctx);
  if (isEmpty(lines)) return;
  drawSectionTitle(
    ctx,
    ctx.strings.sections.contact,
    leftX(ctx),
    leftWidth(ctx),
    sidebarTitleOptions(ctx),
  );
  for (const [index, line] of lines.entries()) {
    drawWrapped(ctx, line, leftX(ctx), leftWidth(ctx));
    gapToNext(ctx, index, lines.length, CONTACT_ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawSkillsSection(ctx: Ctx): void {
  const skills = orEmpty(ctx.resume.skills);
  if (isEmpty(skills)) return;
  drawSectionTitle(
    ctx,
    ctx.strings.sections.skills,
    leftX(ctx),
    leftWidth(ctx),
    sidebarTitleOptions(ctx),
  );
  for (const [index, skill] of skills.entries()) {
    ensureSpace(ctx, KEEP_TOGETHER.bullet);
    drawBullet(ctx, text(skill.name), leftX(ctx), leftWidth(ctx));
    gapToNext(ctx, index, skills.length, ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawLevelDots(ctx: Ctx, level: number, y: number): void {
  const dots = levelDots(
    { level, column: sidebarColumn(ctx.theme), y },
    ctx.theme,
  );
  drawSpecs(ctx.page, ctx.fonts, dots);
}

function drawLanguage(ctx: Ctx, language: Record<string, unknown>): void {
  ensureSpace(ctx, KEEP_TOGETHER.language);
  const baseline = ctx.y;
  drawWrapped(ctx, text(language.language), leftX(ctx), leftWidth(ctx));
  const custom = fieldsOf(language.custom);
  drawLevelDots(ctx, Number(custom.level ?? 0), baseline + 3);
}

function drawLanguagesSection(ctx: Ctx): void {
  const languages = orEmpty(ctx.resume.languages);
  if (isEmpty(languages)) return;
  drawSectionTitle(
    ctx,
    ctx.strings.sections.languages,
    leftX(ctx),
    leftWidth(ctx),
    sidebarTitleOptions(ctx),
  );
  for (const [index, language] of languages.entries()) {
    drawLanguage(ctx, language);
    gapToNext(ctx, index, languages.length, ITEM_GAP);
  }
  ctx.y -= SIDEBAR_SECTION_GAP;
}

function drawCertificate(ctx: Ctx, certificate: Record<string, unknown>): void {
  ensureSpace(ctx, KEEP_TOGETHER.certificate);
  drawWrapped(ctx, text(certificate.name), leftX(ctx), leftWidth(ctx), {
    font: FONT_ROLE.bold,
  });
  const meta = [text(certificate.issuer), formatDate(certificate.date)]
    .filter(hasContent)
    .join(" · ");
  if (hasContent(meta)) {
    drawWrapped(ctx, meta, leftX(ctx), leftWidth(ctx), {
      size: 8,
      color: ctx.theme.palette.muted,
    });
  }
}

function drawCertificatesSection(ctx: Ctx): void {
  const certificates = orEmpty(ctx.resume.certificates);
  if (isEmpty(certificates)) return;
  drawSectionTitle(
    ctx,
    ctx.strings.sections.certificates,
    leftX(ctx),
    leftWidth(ctx),
    sidebarTitleOptions(ctx),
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
