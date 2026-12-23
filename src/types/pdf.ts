import type { PDFDocument, PDFFont, PDFImage, PDFPage, RGB } from "pdf-lib";
import type { DRAW_KIND, FONT_ROLE, HEADER_STYLE } from "../constants/pdf.ts";
import type { Clock } from "./clock.ts";
import type { Locale, PdfStrings } from "./locale.ts";
import type { Concept } from "./questions.ts";
import type { Resume } from "./resume.ts";
import type { TemplateId, TemplateTheme } from "./template.ts";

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
  templateId?: TemplateId;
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

export type FontRole = (typeof FONT_ROLE)[keyof typeof FONT_ROLE];

export type Fonts = Record<FontRole, PDFFont>;

export type DrawKind = (typeof DRAW_KIND)[keyof typeof DRAW_KIND];

export interface TextSpec {
  kind: typeof DRAW_KIND.text;
  value: string;
  x: number;
  y: number;
  size: number;
  font: FontRole;
  color: RGB;
}

export interface LineSpec {
  kind: typeof DRAW_KIND.line;
  start: { x: number; y: number };
  end: { x: number; y: number };
  thickness: number;
  color: RGB;
}

export interface CircleSpec {
  kind: typeof DRAW_KIND.circle;
  x: number;
  y: number;
  size: number;
  color: RGB;
}

export interface RectangleSpec extends Rect {
  kind: typeof DRAW_KIND.rectangle;
  color: RGB;
}

export type DrawSpec = TextSpec | LineSpec | CircleSpec | RectangleSpec;

export interface SpecBlock {
  specs: DrawSpec[];
  nextY: number;
}

export type SpecDrawers = {
  [K in DrawKind]: (
    page: PDFPage,
    fonts: Fonts,
    spec: Extract<DrawSpec, { kind: K }>,
  ) => void;
};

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
  font?: FontRole;
  lineHeight?: number;
}

export interface WrappedTextRequest extends WrapOptions {
  value: string;
  x: number;
  y: number;
  maxWidth: number;
}

export interface SectionTitleRequest {
  title: string;
  x: number;
  width: number;
  y: number;
  ruleColor?: RGB;
}

export interface EntryTitleRequest {
  title: string;
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface LevelDotsRequest {
  level: number;
  column: Column;
  y: number;
}

export interface RightAlignedTextRequest {
  value: string;
  x: number;
  width: number;
  y: number;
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
  theme: TemplateTheme;
}
