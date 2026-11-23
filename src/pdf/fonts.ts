import type { PDFDocument, PDFImage } from "pdf-lib";
import { StandardFonts } from "pdf-lib";
import { isPresent } from "../guards.ts";
import { isPng } from "../media.ts";
import type { Fonts, PhotoInput } from "../types/pdf.ts";

export async function embedFonts(doc: PDFDocument): Promise<Fonts> {
  return {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
}

export async function embedPhoto(
  doc: PDFDocument,
  photo?: PhotoInput,
): Promise<PDFImage | undefined> {
  if (!isPresent(photo)) return undefined;
  return isPng(photo.mime)
    ? await doc.embedPng(photo.bytes)
    : await doc.embedJpg(photo.bytes);
}
