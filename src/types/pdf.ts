import type { PDFDocument, PDFFont, PDFImage, PDFPage } from "pdf-lib";
import type { Resume } from "./resume.ts";

/** Foto-invoer voor de PDF-renderer. */
export interface PhotoInput {
  bytes: Uint8Array;
  mime: string;
}

export interface PdfResult {
  bytes: Uint8Array;
  /** Aantal pagina's; de preview waarschuwt bij meer dan één. */
  pageCount: number;
}

/** De drie ingebedde Helvetica-varianten. */
export interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
}

/** Tekencontext die tijdens het renderen door de pagina's reist. */
export interface Ctx {
  doc: PDFDocument;
  fonts: Fonts;
  page: PDFPage;
  y: number;
  resume: Resume;
  photo?: PDFImage;
  name: string;
}
