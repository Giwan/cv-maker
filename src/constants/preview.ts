export const WARNING_ICON_PATH =
  "M12 2 1 21h22L12 2Zm-1 7h2v6h-2V9Zm0 8h2v2h-2v-2Z";

export const PREVIEW_STATE = {
  rendering: "rendering",
  ready: "ready",
  failed: "failed",
} as const;

export const PREVIEW_LOADING_TEXT = "PDF wordt gemaakt…";

export const PREVIEW_ERROR_PREFIX = "PDF maken mislukt: ";

export const PREVIEW_ERROR_BACK_LABEL = "Terug";

export const PREVIEW_BACK_LABEL = "Inhoud aanpassen";

export const PREVIEW_FRAME_TITLE = "Voorbeeld van je cv";

export const PREVIEW_SINGLE_PAGE_TEXT = "Je cv past op één pagina.";

export const PREVIEW_UNAVAILABLE_NOTICE =
  "De preview is in deze omgeving nog niet beschikbaar.";

export function previewErrorText(message: string): string {
  return `${PREVIEW_ERROR_PREFIX}${message}`;
}

export function pageCountWarningText(pageCount: number): string {
  return `Je cv is ${pageCount} pagina's lang. Dat mag, maar één pagina is ideaal.`;
}
