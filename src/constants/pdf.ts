export const HEADER_STYLE = { full: "full", slim: "slim" } as const;

export const FONT_ROLE = {
  regular: "regular",
  bold: "bold",
  italic: "italic",
} as const;

export const DRAW_KIND = {
  text: "text",
  line: "line",
  circle: "circle",
  rectangle: "rectangle",
} as const;

export const PDF_ATTACHMENT = {
  data: "cv-data.json",
  photoPrefix: "cv-foto",
} as const;

export const PDF_KEY = {
  names: "Names",
  embeddedFiles: "EmbeddedFiles",
  ef: "EF",
  f: "F",
} as const;

export const CV_EXPORT_KIND = "cv-maker/cv";

export const MAX_PDF_BYTES = 20_000_000;

export const PDF_FILE_EXTENSION = "pdf";
