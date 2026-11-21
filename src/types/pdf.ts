import type { PDFDocument, PDFFont, PDFImage, PDFPage, RGB } from "pdf-lib";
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

/**
 * Vierkant waarbinnen een foto wordt getekend. `x` en `y` zijn de linkerbeneden-
 * hoek in PDF-punten; `size` is zowel de breedte als de hoogte.
 */
export interface PhotoBox {
  x: number;
  y: number;
  size: number;
}

/** Rechthoek in PDF-punten; `y` is de onderkant. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Horizontale strook waarin een kolom tekent. */
export interface Column {
  x: number;
  width: number;
}

/** Positie van de naam en de functietitel in de band. */
export interface HeaderText {
  x: number;
  nameY: number;
  titleY: number;
}

/** `full` is de hoge band op pagina 1, `slim` de dunne band op vervolgpagina's. */
export type HeaderStyle = "full" | "slim";

/** Opmaak van een afgebroken tekstregel. */
export interface WrapOptions {
  size?: number;
  color?: RGB;
  font?: PDFFont;
  lineHeight?: number;
}

/** Opmaak van een sectiekop. */
export interface SectionTitleOptions {
  ruleColor?: RGB;
}

/** Opmaak van een ronde foto: breedte van de lichte ring eromheen. */
export interface RoundPhotoOptions {
  ringWidth?: number;
  ringColor?: RGB;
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
