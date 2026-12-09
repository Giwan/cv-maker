export const WARNING_ICON_PATH =
  "M12 2 1 21h22L12 2Zm-1 7h2v6h-2V9Zm0 8h2v2h-2v-2Z";

export const PREVIEW_STATE = {
  idle: "idle",
  rendering: "rendering",
  ready: "ready",
  failed: "failed",
} as const;

export const PREVIEW_RAIL_DEBOUNCE_MS = 500;

export const PREVIEW_RAIL_WIDE_QUERY = "(min-width: 1280px)";

export const PREVIEW_RAIL_ID = "live-preview";

export const PREVIEW_RAIL_LABEL = "Live voorbeeld";

export const PREVIEW_RAIL_SIZE_LABEL = "A4";

export const PREVIEW_RAIL_TOGGLE_LABEL = "Voorbeeld";

export const PREVIEW_RAIL_CLOSE_LABEL = "Sluiten";

export const PREVIEW_RAIL_EMPTY_TEXT = "Vul je CV in om een voorbeeld te zien.";

export const PREVIEW_LOADING_TEXT = "PDF wordt gemaakt…";

export const PREVIEW_ERROR_PREFIX = "PDF maken mislukt: ";

export const PREVIEW_ERROR_BACK_LABEL = "Terug";

export const PREVIEW_BACK_LABEL = "Inhoud aanpassen";

export const PREVIEW_FRAME_TITLE = "Voorbeeld van je curriculum vitae";

export const PREVIEW_SINGLE_PAGE_TEXT = "Je CV past op één pagina.";

export const PREVIEW_UNAVAILABLE_NOTICE =
  "De preview is in deze omgeving nog niet beschikbaar.";

export function previewErrorText(message: string): string {
  return `${PREVIEW_ERROR_PREFIX}${message}`;
}

export function pageCountWarningText(pageCount: number): string {
  return `Je CV is ${pageCount} pagina's lang. Dat mag, maar één pagina is ideaal.`;
}

export const PREVIEW_EXPORT_LABEL = "Opslaan als PDF";

export const PREVIEW_FINISH_LABEL = "Afronden en gegevens wissen";

export const EXPORT_SUCCESS_PREFIX = "Opgeslagen: ";

export const EXPORT_DOWNLOAD_STARTED_PREFIX = "Download gestart: ";

export const EXPORT_FAILED_PREFIX = "Opslaan mislukt: ";

export const PREVIEW_PHOTO_MISSING_NOTICE =
  "De opgeslagen foto kon niet worden geladen. De pdf bevat geen foto.";

export function exportSuccessText(path: string): string {
  return `${EXPORT_SUCCESS_PREFIX}${path}`;
}

export function exportDownloadStartedText(fileName: string): string {
  return `${EXPORT_DOWNLOAD_STARTED_PREFIX}${fileName}`;
}

export function exportFailedText(message: string): string {
  return `${EXPORT_FAILED_PREFIX}${message}`;
}
