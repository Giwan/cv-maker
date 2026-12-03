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

export const ADD_ICON_PATH = "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z";

export const RADIO_ID_PREFIX = "radio";

export const RATING_ID_PREFIX = "rating";

export const PICK_ID_PREFIX = "pick";

export const PICK_CUSTOM_ID_PREFIX = "pick-custom";

export const PERIOD_ID_PREFIX = "periode";

export const WEBKIT_TABINDEX = 0;

export const PICKLIST_CUSTOM_PLACEHOLDER = "Eigen toevoegen";

export const PICKLIST_CUSTOM_ARIA_LABEL = "Eigen optie toevoegen";

export const PICKLIST_ADD_LABEL = "Toevoegen";

export const PERIOD_VAN_LABEL = "Van";

export const PERIOD_TOT_LABEL = "Tot";

export const PERIOD_HEDEN_LABEL = "Nog bezig (heden)";

export function yearRangeErrorText(min: number, max: number): string {
  return `Vul een jaartal tussen ${min} en ${max} in.`;
}

export const APP_EYEBROW = "CV-Maker";

export const UNMIGRATED_FIELD_NOTICE =
  "Dit veldtype is nog niet gemigreerd naar de nieuwe opbouw.";
