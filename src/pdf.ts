import {
  PDFDocument,
  type PDFFont,
  type PDFImage,
  rgb,
  StandardFonts,
} from "pdf-lib";
import type { Ctx, Fonts, PdfResult, PhotoInput } from "./types/pdf.ts";
import type { Resume } from "./types/resume.ts";

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 40;
const BAND_HEIGHT = 118;
const LEFT_WIDTH = 190;
const RIGHT_X = MARGIN + LEFT_WIDTH + 20;
const RIGHT_WIDTH = A4.width - MARGIN - RIGHT_X;

const NAVY = rgb(0.12, 0.16, 0.27);
const INK = rgb(0.13, 0.13, 0.14);
const MUTED = rgb(0.42, 0.42, 0.46);
const LINE = rgb(0.84, 0.84, 0.87);
const WHITE = rgb(1, 1, 1);
const LABEL = rgb(0.82, 0.84, 0.9);

// ---------------------------------------------------------------------------
// Tekst
// ---------------------------------------------------------------------------

function text(value: unknown): string {
  if (value === undefined || value === null) return "";
  return String(value);
}

/**
 * "2020 – heden" als er een einddatum ontbreekt, "2020 – 2024" als die er is.
 * Zonder startdatum blijft het leeg: een lege periode is geen "heden".
 */
function formatDate(value: unknown): string {
  const raw = text(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  return match ? `${match[1]}-${match[2]}` : raw;
}

function periodText(start: unknown, end: unknown): string {
  const from = formatDate(start);
  const to = formatDate(end);
  if (!from) return to;
  if (!to) return `${from} – heden`;
  return `${from} – ${to}`;
}

/** Breekt een tekst af op de opgegeven breedte. */
function wrap(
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
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapped(
  ctx: Ctx,
  value: string,
  x: number,
  maxWidth: number,
  options: {
    size?: number;
    color?: typeof INK;
    font?: PDFFont;
    lineHeight?: number;
  } = {},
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

function drawCenteredText(
  ctx: Ctx,
  value: string,
  size: number,
  font: PDFFont,
  color: typeof INK,
  y: number,
): void {
  const width = font.widthOfTextAtSize(value, size);
  ctx.page.drawText(value, { x: (A4.width - width) / 2, y, size, font, color });
}

/** Rechts uitgelijnde meta-tekst (bijv. een periode) op de huidige regel. */
function drawRightAligned(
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

// ---------------------------------------------------------------------------
// Secties en opsommingen
// ---------------------------------------------------------------------------

function drawSectionTitle(
  ctx: Ctx,
  title: string,
  x: number,
  width: number,
): void {
  ctx.page.drawText(title.toUpperCase(), {
    x,
    y: ctx.y,
    size: 8.5,
    font: ctx.fonts.bold,
    color: NAVY,
  });
  ctx.y -= 8;
  ctx.page.drawLine({
    start: { x, y: ctx.y },
    end: { x: x + width, y: ctx.y },
    thickness: 0.7,
    color: LINE,
  });
  ctx.y -= 14;
}

function drawBullet(ctx: Ctx, value: string, x: number, width: number): void {
  ctx.page.drawCircle({
    x: x + 4,
    y: ctx.y + 2.5,
    size: 1.6,
    color: NAVY,
  });
  drawWrapped(ctx, value, x + 12, width - 12, { size: 9 });
}

/** Kop van een werk- of opleidingsregel: titel links, periode rechts. */
function drawEntryHeading(
  ctx: Ctx,
  title: string,
  period: string,
  x: number,
  width: number,
): void {
  ctx.page.drawText(title, {
    x,
    y: ctx.y,
    size: 10,
    font: ctx.fonts.bold,
    color: INK,
  });
  drawRightAligned(ctx, period, x, width);
  ctx.y -= 13;
}

// ---------------------------------------------------------------------------
// Koptekst en paginering
// ---------------------------------------------------------------------------

function drawCompactHeader(ctx: Ctx): void {
  ctx.page.drawRectangle({
    x: 0,
    y: A4.height - 42,
    width: A4.width,
    height: 42,
    color: NAVY,
  });
  ctx.page.drawText(ctx.name, {
    x: MARGIN,
    y: A4.height - 27,
    size: 12,
    font: ctx.fonts.bold,
    color: WHITE,
  });
  ctx.y = A4.height - 70;
}

function drawHeaderPhoto(ctx: Ctx): void {
  if (!ctx.photo) return;
  // De foto staat links in de band, verticaal gecentreerd. Een ronde
  // uitsnede kan pdf-lib niet maskeren; zie de README (bekende afwijking).
  const size = 84;
  const bandBottom = A4.height - BAND_HEIGHT;
  ctx.page.drawImage(ctx.photo, {
    x: MARGIN,
    y: bandBottom + (BAND_HEIGHT - size) / 2,
    width: size,
    height: size,
  });
}

function drawFullHeader(ctx: Ctx): void {
  ctx.page.drawRectangle({
    x: 0,
    y: A4.height - BAND_HEIGHT,
    width: A4.width,
    height: BAND_HEIGHT,
    color: NAVY,
  });
  drawHeaderPhoto(ctx);
  // Naam en functietitel staan horizontaal gecentreerd in de band, zoals in
  // het voorbeeldsjabloon.
  drawCenteredText(
    ctx,
    ctx.name.toUpperCase(),
    22,
    ctx.fonts.bold,
    WHITE,
    A4.height - 56,
  );
  const label = text(ctx.resume.basics.label);
  if (label) {
    drawCenteredText(
      ctx,
      label.toUpperCase(),
      10,
      ctx.fonts.regular,
      LABEL,
      A4.height - 80,
    );
  }
  ctx.y = A4.height - BAND_HEIGHT - 28;
}

function drawHeader(ctx: Ctx, slim = false): void {
  if (slim) drawCompactHeader(ctx);
  else drawFullHeader(ctx);
}

function ensureSpace(ctx: Ctx, needed: number): void {
  if (ctx.y - needed >= MARGIN + 20) return;
  ctx.page = ctx.doc.addPage([A4.width, A4.height]);
  drawHeader(ctx, true);
}

// ---------------------------------------------------------------------------
// Linkerkolom
// ---------------------------------------------------------------------------

/**
 * "Rijbewijs: B — Nederland" als de klant er een heeft. Het land staat in het
 * detailveld, zodat het altijd zichtbaar blijft.
 */
function driversLicenseLine(basics: Record<string, unknown>): string | null {
  const custom = basics.custom as Record<string, unknown> | undefined;
  if (custom?.driversLicense !== "Ja") return null;
  const details = text(custom.driversLicenseDetails).trim();
  return details ? `Rijbewijs: ${details}` : "Rijbewijs";
}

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
  drawSectionTitle(ctx, "Contact", MARGIN, LEFT_WIDTH);
  for (const line of lines) {
    drawWrapped(ctx, line, MARGIN, LEFT_WIDTH, { size: 9 });
    ctx.y -= 3;
  }
  ctx.y -= 12;
}

function drawSkillsSection(ctx: Ctx): void {
  const skills = ctx.resume.skills ?? [];
  if (skills.length === 0) return;
  drawSectionTitle(ctx, "Vaardigheden", MARGIN, LEFT_WIDTH);
  for (const skill of skills) {
    ensureSpace(ctx, 16);
    drawBullet(ctx, text(skill.name), MARGIN, LEFT_WIDTH);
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
      x: MARGIN + LEFT_WIDTH - 10 - (4 - index) * 11,
      y,
      size: 2.6,
      color: index < level ? NAVY : LINE,
    });
  }
}

function drawLanguage(ctx: Ctx, language: Record<string, unknown>): void {
  ensureSpace(ctx, 18);
  ctx.page.drawText(text(language.language), {
    x: MARGIN,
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
  drawSectionTitle(ctx, "Talen", MARGIN, LEFT_WIDTH);
  for (const language of languages) drawLanguage(ctx, language);
  ctx.y -= 12;
}

function drawCertificate(ctx: Ctx, certificate: Record<string, unknown>): void {
  ensureSpace(ctx, 26);
  drawWrapped(ctx, text(certificate.name), MARGIN, LEFT_WIDTH, {
    size: 9,
    font: ctx.fonts.bold,
  });
  const meta = [text(certificate.issuer), formatDate(certificate.date)]
    .filter(Boolean)
    .join(" · ");
  if (meta) {
    drawWrapped(ctx, meta, MARGIN, LEFT_WIDTH, { size: 8, color: MUTED });
  }
  ctx.y -= 6;
}

function drawCertificatesSection(ctx: Ctx): void {
  const certificates = ctx.resume.certificates ?? [];
  if (certificates.length === 0) return;
  drawSectionTitle(ctx, "Certificaten", MARGIN, LEFT_WIDTH);
  for (const certificate of certificates) drawCertificate(ctx, certificate);
}

function drawLeftColumn(ctx: Ctx): void {
  drawContactSection(ctx);
  drawSkillsSection(ctx);
  drawLanguagesSection(ctx);
  drawCertificatesSection(ctx);
}

// ---------------------------------------------------------------------------
// Rechterkolom
// ---------------------------------------------------------------------------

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

function drawRightColumn(ctx: Ctx): void {
  drawSummarySection(ctx);
  drawWorkSection(ctx);
  drawEducationSection(ctx);
}

// ---------------------------------------------------------------------------
// Ingang
// ---------------------------------------------------------------------------

async function embedFonts(doc: PDFDocument): Promise<Fonts> {
  return {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
}

async function embedPhoto(
  doc: PDFDocument,
  photo?: PhotoInput,
): Promise<PDFImage | undefined> {
  if (!photo) return undefined;
  return photo.mime === "image/png"
    ? await doc.embedPng(photo.bytes)
    : await doc.embedJpg(photo.bytes);
}

export async function renderPdf(
  resume: Resume,
  photo?: PhotoInput,
): Promise<PdfResult> {
  const doc = await PDFDocument.create();
  const fonts = await embedFonts(doc);
  const image = await embedPhoto(doc, photo);

  const page = doc.addPage([A4.width, A4.height]);
  const top = A4.height - BAND_HEIGHT - 28;
  const ctx: Ctx = {
    doc,
    fonts,
    page,
    y: top,
    resume,
    photo: image,
    name: text(resume.basics.name) || "CV",
  };

  drawHeader(ctx);
  // De kolommen hebben elk hun eigen cursor: de linkerkolom mag de
  // rechterkolom niet naar beneden duwen.
  drawLeftColumn(ctx);
  ctx.page = page;
  ctx.y = top;
  drawRightColumn(ctx);

  doc.setTitle(`CV - ${ctx.name}`);
  doc.setAuthor(ctx.name);
  doc.setCreator("CV-maker");
  const bytes = await doc.save();
  return { bytes, pageCount: doc.getPageCount() };
}
