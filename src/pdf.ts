import { PDFDocument } from "pdf-lib";
import { systemClock } from "./clock.ts";
import { APP_NAME } from "./constants/app.ts";
import { CV_EXPANSION_CAPITALIZED } from "./constants/cv.ts";
import { DEFAULT_LOCALE } from "./constants/locale.ts";
import { hasContent } from "./guards.ts";
import { pdfStringsFor } from "./locales.ts";
import type {
  Ctx,
  PdfResult,
  PhotoInput,
  RenderPdfOptions,
} from "./types/pdf.ts";
import type { PdfStrings } from "./types/locale.ts";
import type { Resume } from "./types/resume.ts";
import type { TemplateTheme } from "./types/template.ts";
import { embedCvData } from "./pdf/data.ts";
import { embedFonts, embedPhoto } from "./pdf/fonts.ts";
import { contentTop } from "./pdf/layout.ts";
import { templateFor } from "./pdf/templates/registry.ts";
import { A4 } from "./pdf/theme.ts";
import { text } from "./pdf/text.ts";

async function createContext(
  resume: Resume,
  photo: PhotoInput | undefined,
  strings: PdfStrings,
  theme: TemplateTheme,
): Promise<Ctx> {
  const doc = await PDFDocument.create();
  const fonts = await embedFonts(doc);
  const image = await embedPhoto(doc, photo);
  const page = doc.addPage([A4.width, A4.height]);
  return {
    doc,
    fonts,
    page,
    y: contentTop(theme),
    resume,
    photo: image,
    name: text(resume.basics.name) || CV_EXPANSION_CAPITALIZED,
    strings,
    theme,
  };
}

function documentTitle(name: string): string {
  return hasContent(name)
    ? `${CV_EXPANSION_CAPITALIZED} - ${name}`
    : CV_EXPANSION_CAPITALIZED;
}

function setDocumentInfo(doc: Ctx["doc"], resume: Resume): void {
  const name = text(resume.basics.name);
  doc.setTitle(documentTitle(name));
  if (hasContent(name)) doc.setAuthor(name);
  doc.setCreator(APP_NAME);
}

export async function renderPdf(
  options: RenderPdfOptions,
): Promise<PdfResult> {
  const clock = options.clock ?? systemClock;
  const locale = options.locale ?? DEFAULT_LOCALE;
  const strings = pdfStringsFor(locale);
  const template = templateFor(options.templateId);
  const ctx = await createContext(
    options.resume,
    options.photo,
    strings,
    template.theme,
  );
  template.render(ctx);
  setDocumentInfo(ctx.doc, ctx.resume);
  if (options.concept) {
    await embedCvData({
      doc: ctx.doc,
      concept: options.concept,
      photo: options.photo,
      clock,
      strings,
    });
  }
  const bytes = await ctx.doc.save();
  return { bytes, pageCount: ctx.doc.getPageCount() };
}
