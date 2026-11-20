import {
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  rgb,
  StandardFonts,
} from "pdf-lib";
import type { Resume } from "./resume.ts";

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

export interface PhotoInput {
  bytes: Uint8Array;
  mime: string;
}

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
}

interface Ctx {
  doc: PDFDocument;
  fonts: Fonts;
  page: PDFPage;
  y: number;
  resume: Resume;
  photo?: PDFImage;
  name: string;
}

function text(value: unknown): string {
  if (value === undefined || value === null) return "";
  return String(value);
}

/**
 * "2020 – heden" als er een einddatum ontbreekt, "2020 – 2024" als die er is.
 * Zonder startdatum blijft het leeg: een lege periode is geen "heden".
 */
function periodText(start: unknown, end: unknown): string {
  const from = text(start);
  const to = text(end);
  if (!from) return to;
  if (!to) return `${from} – heden`;
  return `${from} – ${to}`;
}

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
): number {
  const size = options.size ?? 9;
  const font = options.font ?? ctx.fonts.regular;
  const color = options.color ?? INK;
  const lineHeight = options.lineHeight ?? size * 1.42;
  const lines = wrap(value, font, size, maxWidth);
  for (const line of lines) {
    ctx.page.drawText(line, { x, y: ctx.y, size, font, color });
    ctx.y -= lineHeight;
  }
  return lines.length;
}

function drawSectionTitle(
  ctx: Ctx,
  title: string,
  x: number,
  width: number,
): void {
  ctx.page.drawCircle({ x: x + 4, y: ctx.y + 3, size: 3, color: NAVY });
  ctx.page.drawText(title.toUpperCase(), {
    x: x + 14,
    y: ctx.y,
    size: 8.5,
    font: ctx.fonts.bold,
    color: NAVY,
  });
  ctx.y -= 7;
  ctx.page.drawLine({
    start: { x, y: ctx.y },
    end: { x: x + width, y: ctx.y },
    thickness: 0.7,
    color: LINE,
  });
  ctx.y -= 13;
}

function drawBullet(ctx: Ctx, value: string, x: number, width: number): void {
  const bulletX = x + 2;
  const textX = x + 12;
  ctx.page.drawCircle({
    x: bulletX + 2,
    y: ctx.y + 2.5,
    size: 1.6,
    color: NAVY,
  });
  drawWrapped(ctx, value, textX, width - 12, { size: 9 });
}

function drawHeader(ctx: Ctx, slim = false): void {
  const { page } = ctx;
  if (slim) {
    page.drawRectangle({
      x: 0,
      y: A4.height - 42,
      width: A4.width,
      height: 42,
      color: NAVY,
    });
    page.drawText(ctx.name, {
      x: MARGIN,
      y: A4.height - 27,
      size: 12,
      font: ctx.fonts.bold,
      color: WHITE,
    });
    ctx.y = A4.height - 70;
    return;
  }

  page.drawRectangle({
    x: 0,
    y: A4.height - BAND_HEIGHT,
    width: A4.width,
    height: BAND_HEIGHT,
    color: NAVY,
  });

  if (ctx.photo) {
    // De foto staat links in de band, verticaal gecentreerd. Een ronde
    // uitsnede kan pdf-lib niet maskeren; zie de README (bekende afwijking).
    const size = 84;
    const bandBottom = A4.height - BAND_HEIGHT;
    page.drawImage(ctx.photo, {
      x: MARGIN,
      y: bandBottom + (BAND_HEIGHT - size) / 2,
      width: size,
      height: size,
    });
  }

  // Naam en functietitel staan horizontaal gecentreerd in de band, zoals in
  // het voorbeeldsjabloon.
  const nameSize = 22;
  const name = ctx.name.toUpperCase();
  const nameWidth = ctx.fonts.bold.widthOfTextAtSize(name, nameSize);
  page.drawText(name, {
    x: (A4.width - nameWidth) / 2,
    y: A4.height - 56,
    size: nameSize,
    font: ctx.fonts.bold,
    color: WHITE,
  });
  const label = text(ctx.resume.basics.label);
  if (label) {
    const labelSize = 10;
    const labelText = label.toUpperCase();
    const labelWidth = ctx.fonts.regular.widthOfTextAtSize(
      labelText,
      labelSize,
    );
    page.drawText(labelText, {
      x: (A4.width - labelWidth) / 2,
      y: A4.height - 80,
      size: labelSize,
      font: ctx.fonts.regular,
      color: rgb(0.82, 0.84, 0.9),
    });
  }
  ctx.y = A4.height - BAND_HEIGHT - 28;
}

function ensureSpace(ctx: Ctx, needed: number): void {
  if (ctx.y - needed >= MARGIN + 20) return;
  ctx.page = ctx.doc.addPage([A4.width, A4.height]);
  drawHeader(ctx, true);
}

function drawLeftColumn(ctx: Ctx): void {
  const x = MARGIN;
  const width = LEFT_WIDTH;
  const basics = ctx.resume.basics;

  const contactLines: string[] = [];
  if (basics.phone) contactLines.push(text(basics.phone));
  if (basics.email) contactLines.push(text(basics.email));
  const location = basics.location as Record<string, unknown> | undefined;
  if (location?.city) contactLines.push(text(location.city));
  if (basics.url) contactLines.push(text(basics.url));

  if (contactLines.length > 0) {
    drawSectionTitle(ctx, "Contact", x, width);
    for (const line of contactLines) {
      drawWrapped(ctx, line, x, width, { size: 9 });
      ctx.y -= 2;
    }
    ctx.y -= 8;
  }

  const skills = (ctx.resume.skills ?? []) as Record<string, unknown>[];
  if (skills.length > 0) {
    drawSectionTitle(ctx, "Vaardigheden", x, width);
    for (const skill of skills) {
      ensureSpace(ctx, 16);
      drawBullet(ctx, text(skill.name), x, width);
      ctx.y -= 2;
    }
    ctx.y -= 8;
  }

  const languages = (ctx.resume.languages ?? []) as Record<string, unknown>[];
  if (languages.length > 0) {
    drawSectionTitle(ctx, "Talen", x, width);
    for (const language of languages) {
      ensureSpace(ctx, 18);
      const name = text(language.language);
      ctx.page.drawText(name, {
        x,
        y: ctx.y,
        size: 9,
        font: ctx.fonts.regular,
        color: INK,
      });
      const custom = language.custom as Record<string, unknown> | undefined;
      const level = Number(custom?.level ?? 0);
      const dotY = ctx.y + 3;
      for (let index = 0; index < 5; index++) {
        ctx.page.drawCircle({
          x: x + width - 10 - index * 11,
          y: dotY,
          size: 2.6,
          color: index < level ? NAVY : LINE,
        });
      }
      ctx.y -= 16;
    }
    ctx.y -= 8;
  }

  const certificates = (ctx.resume.certificates ?? []) as Record<
    string,
    unknown
  >[];
  if (certificates.length > 0) {
    drawSectionTitle(ctx, "Certificaten", x, width);
    for (const certificate of certificates) {
      ensureSpace(ctx, 26);
      drawWrapped(ctx, text(certificate.name), x, width, {
        size: 9,
        font: ctx.fonts.bold,
      });
      const meta = [text(certificate.issuer), text(certificate.date)]
        .filter(Boolean)
        .join(" · ");
      if (meta) {
        drawWrapped(ctx, meta, x, width, { size: 8, color: MUTED });
      }
      ctx.y -= 4;
    }
  }
}

function drawRightColumn(ctx: Ctx): void {
  const x = RIGHT_X;
  const width = RIGHT_WIDTH;
  const basics = ctx.resume.basics;

  const summary = text(basics.summary);
  if (summary) {
    ensureSpace(ctx, 60);
    drawSectionTitle(ctx, "Profiel", x, width);
    drawWrapped(ctx, summary, x, width, { size: 9.2 });
    ctx.y -= 10;
  }

  const work = (ctx.resume.work ?? []) as Record<string, unknown>[];
  if (work.length > 0) {
    ensureSpace(ctx, 40);
    drawSectionTitle(ctx, "Werkervaring", x, width);
    for (const job of work) {
      ensureSpace(ctx, 70);
      const company = text(job.name);
      const position = text(job.position);
      const period = periodText(job.startDate, job.endDate);

      ctx.page.drawText(company, {
        x,
        y: ctx.y,
        size: 10,
        font: ctx.fonts.bold,
        color: INK,
      });
      if (period) {
        const periodWidth = ctx.fonts.regular.widthOfTextAtSize(period, 8);
        ctx.page.drawText(period, {
          x: x + width - periodWidth,
          y: ctx.y + 1,
          size: 8,
          font: ctx.fonts.regular,
          color: MUTED,
        });
      }
      ctx.y -= 13;
      if (position) {
        drawWrapped(ctx, position, x, width, {
          size: 9,
          font: ctx.fonts.italic,
          color: MUTED,
        });
      }
      const highlights = (job.highlights ?? []) as string[];
      for (const highlight of highlights) {
        ensureSpace(ctx, 16);
        drawBullet(ctx, text(highlight), x, width);
      }
      ctx.y -= 8;
    }
  }

  const education = (ctx.resume.education ?? []) as Record<string, unknown>[];
  if (education.length > 0) {
    ensureSpace(ctx, 40);
    drawSectionTitle(ctx, "Opleiding", x, width);
    for (const study of education) {
      ensureSpace(ctx, 55);
      const institution = text(study.institution);
      const area = [text(study.studyType), text(study.area)]
        .filter(Boolean)
        .join(" ");
      const period = periodText(study.startDate, study.endDate);

      ctx.page.drawText(institution, {
        x,
        y: ctx.y,
        size: 10,
        font: ctx.fonts.bold,
        color: INK,
      });
      if (period) {
        const periodWidth = ctx.fonts.regular.widthOfTextAtSize(period, 8);
        ctx.page.drawText(period, {
          x: x + width - periodWidth,
          y: ctx.y + 1,
          size: 8,
          font: ctx.fonts.regular,
          color: MUTED,
        });
      }
      ctx.y -= 13;
      if (area) {
        drawWrapped(ctx, area, x, width, { size: 9, color: MUTED });
      }
      if (study.score) {
        drawWrapped(ctx, `Cijfer: ${text(study.score)}`, x, width, {
          size: 8.5,
          color: MUTED,
        });
      }
      ctx.y -= 8;
    }
  }
}

export interface PdfResult {
  bytes: Uint8Array;
  /** Aantal pagina's; de preview waarschuwt bij meer dan één. */
  pageCount: number;
}

export async function renderPdf(
  resume: Resume,
  photo?: PhotoInput,
): Promise<PdfResult> {
  const doc = await PDFDocument.create();
  const fonts: Fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };

  let image: PDFImage | undefined;
  if (photo) {
    image = photo.mime === "image/png"
      ? await doc.embedPng(photo.bytes)
      : await doc.embedJpg(photo.bytes);
  }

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
