/**
 * Insluiten van de Helvetica-varianten en van de klantfoto.
 */

import type { PDFDocument, PDFImage } from "pdf-lib";
import { StandardFonts } from "pdf-lib";
import type { Fonts, PhotoInput } from "../types/pdf.ts";

/** De drie Helvetica-varianten die het sjabloon gebruikt. */
export async function embedFonts(doc: PDFDocument): Promise<Fonts> {
  return {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
}

/** De foto als PNG of JPEG; `undefined` als de klant er geen uploadde. */
export async function embedPhoto(
  doc: PDFDocument,
  photo?: PhotoInput,
): Promise<PDFImage | undefined> {
  if (!photo) return undefined;
  return photo.mime === "image/png"
    ? await doc.embedPng(photo.bytes)
    : await doc.embedJpg(photo.bytes);
}
