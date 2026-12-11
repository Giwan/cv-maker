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
