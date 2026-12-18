import type { PDFDocument, PDFFont, PDFImage, PDFPage, RGB } from "pdf-lib";
import type { HEADER_STYLE } from "../constants/pdf.ts";
import type { Clock } from "./clock.ts";
import type { Locale, PdfStrings } from "./locale.ts";
import type { Concept } from "./questions.ts";
import type { Resume } from "./resume.ts";

export interface PhotoInput {
  bytes: Uint8Array;
  mime: string;
}

export interface RenderPdfOptions {
  resume: Resume;
  photo?: PhotoInput;
  concept?: Concept;
  clock?: Clock;
  locale?: Locale;
}

export interface EmbedCvDataOptions {
  doc: PDFDocument;
  concept: Concept;
  photo?: PhotoInput;
  clock: Clock;
  strings: PdfStrings;
}

export interface PdfResult {
  bytes: Uint8Array;
  pageCount: number;
}

export interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
}

export interface PhotoBox {
  x: number;
  y: number;
  size: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Column {
  x: number;
  width: number;
}

export interface HeaderText {
  x: number;
  nameY: number;
  titleY: number;
}

export type HeaderStyle = (typeof HEADER_STYLE)[keyof typeof HEADER_STYLE];

export interface WrapOptions {
  size?: number;
  color?: RGB;
  font?: PDFFont;
  lineHeight?: number;
}

export interface SectionTitleOptions {
  ruleColor?: RGB;
}

export interface RoundPhotoOptions {
  ringWidth?: number;
  ringColor?: RGB;
}

export interface Ctx {
  doc: PDFDocument;
  fonts: Fonts;
  page: PDFPage;
  y: number;
  resume: Resume;
  photo?: PDFImage;
  name: string;
  strings: PdfStrings;
}
