/**
 * De linkerkolom: contact, vaardigheden, talen en certificaten. Alles tekent
 * binnen het tekstvak van de grijze zijbalk.
 */

import type { Ctx } from "../types/pdf.ts";
import { LEFT_COLUMN } from "./layout.ts";
import { ensureSpace } from "./pagination.ts";
import { drawBullet, drawSectionTitle } from "./section.ts";
import { INK, LINE, MUTED, NAVY, SIDEBAR_RULE } from "./theme.ts";
import { drawWrapped, formatDate, text } from "./text.ts";

const { x: LEFT_X, width: LEFT_WIDTH } = LEFT_COLUMN;

/** "Rijbewijs: B — Nederland" als de klant er een heeft. */
function driversLicenseLine(basics: Record<string, unknown>): string | null {
  const custom = basics.custom as Record<string, unknown> | undefined;
  if (custom?.driversLicense !== "Ja") return null;
  const details = text(custom.driversLicenseDetails).trim();
  return details ? `Rijbewijs: ${details}` : "Rijbewijs";
}

/** De regels onder CONTACT, in de volgorde van het voorbeeld. */
function contactLines(basics: Record<string, unknown>): string[] {
  const location = basics.location as Record<string, unknown> | undefined;
  return [
    basics.phone,
    basics.email,
    location?.city,
    basics.url,
    driversLicenseLine(basics),
  ]
    .filter(Boolean)
    .map(text);
}

function drawContactSection(ctx: Ctx): void {
  const lines = contactLines(ctx.resume.basics);
  if (lines.length === 0) return;
  drawSectionTitle(ctx, "Contact", LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const line of lines) {
    drawWrapped(ctx, line, LEFT_X, LEFT_WIDTH, { size: 9 });
    ctx.y -= 3;
  }
  ctx.y -= 12;
}

function drawSkillsSection(ctx: Ctx): void {
  const skills = ctx.resume.skills ?? [];
  if (skills.length === 0) return;
  drawSectionTitle(ctx, "Vaardigheden", LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const skill of skills) {
    ensureSpace(ctx, 16);
    drawBullet(ctx, text(skill.name), LEFT_X, LEFT_WIDTH);
    ctx.y -= 3;
  }
  ctx.y -= 12;
}

/**
 * Vijf niveaustippen, rechts uitgelijnd en van links naar rechts gevuld:
 * niveau 4 kleurt de vier linker stippen. Stip 0 staat dus links.
 */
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
  ctx.page.drawText(text(language.language), {
    x: LEFT_X,
    y: ctx.y,
    size: 9,
    font: ctx.fonts.regular,
    color: INK,
  });
  const custom = language.custom as Record<string, unknown> | undefined;
  drawLevelDots(ctx, Number(custom?.level ?? 0), ctx.y + 3);
  ctx.y -= 18;
}

function drawLanguagesSection(ctx: Ctx): void {
  const languages = ctx.resume.languages ?? [];
  if (languages.length === 0) return;
  drawSectionTitle(ctx, "Talen", LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const language of languages) drawLanguage(ctx, language);
  ctx.y -= 12;
}

function drawCertificate(ctx: Ctx, certificate: Record<string, unknown>): void {
  ensureSpace(ctx, 16);
  drawWrapped(ctx, text(certificate.name), LEFT_X, LEFT_WIDTH, {
    size: 9,
    font: ctx.fonts.bold,
  });
  const meta = [text(certificate.issuer), formatDate(certificate.date)]
    .filter(Boolean)
    .join(" · ");
  if (meta) {
    drawWrapped(ctx, meta, LEFT_X, LEFT_WIDTH, { size: 8, color: MUTED });
  }
  ctx.y -= 6;
}

function drawCertificatesSection(ctx: Ctx): void {
  const certificates = ctx.resume.certificates ?? [];
  if (certificates.length === 0) return;
  drawSectionTitle(ctx, "Certificaten", LEFT_X, LEFT_WIDTH, {
    ruleColor: SIDEBAR_RULE,
  });
  for (const certificate of certificates) drawCertificate(ctx, certificate);
}

/** Tekent de vier secties van de linkerkolom, van boven naar beneden. */
export function drawLeftColumn(ctx: Ctx): void {
  drawContactSection(ctx);
  drawSkillsSection(ctx);
  drawLanguagesSection(ctx);
  drawCertificatesSection(ctx);
}
