export const FIELD_ID_PREFIX = "veld";

export const FIELD_TITLE_ID_PREFIX = "titel";

export const FIELD_ERROR_SUFFIX = "fout";

export const DEFAULT_ANSWER_PLACEHOLDER = "Jouw antwoord";

export const DEFAULT_YEAR_PLACEHOLDER = "JJJJ";

export const DEFAULT_TEXTAREA_ROWS = 4;

export const YEAR_INPUT_LENGTH = 4;

export const EARLIEST_YEAR = 1950;

export const YEARS_AHEAD = 6;

export const CHECK_ICON_PATH =
  "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 13.6-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7Z";

export function yearRangeErrorText(min: number, max: number): string {
  return `Vul een jaartal tussen ${min} en ${max} in.`;
}

export const APP_EYEBROW = "CV-Maker";

export const UNMIGRATED_FIELD_NOTICE =
  "Dit veldtype is nog niet gemigreerd naar de nieuwe opbouw.";
