export const PHOTO_ICON_PATH =
  "M9 3 7.2 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z";

export const CLOSE_ICON_PATH =
  "M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3l6.3-6.3L2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3 1.4 1.4Z";

export const PHOTO_INPUT_PREFIX = "foto";

export const PHOTO_CHOOSE_SUFFIX = "kiezen";

export const PHOTO_CHOOSE_LABEL = "Foto kiezen";

export const PHOTO_REMOVE_LABEL = "Verwijderen";

export const PHOTO_PREVIEW_ALT = "Gekozen foto";

export const PHOTO_SAVE_FAILED_PREFIX = "Foto opslaan mislukt: ";

export const PHOTO_REMOVE_FAILED = "Foto verwijderen mislukt.";

export const PHOTO_LOAD_FAILED = "De opgeslagen foto kon niet worden geladen.";

export const PHOTO_UNAVAILABLE_NOTICE =
  "Foto's worden in deze omgeving nog niet ondersteund.";

export function photoSaveFailedText(message: string): string {
  return `${PHOTO_SAVE_FAILED_PREFIX}${message}`;
}
