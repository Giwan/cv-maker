import { ANSWER_NO } from "./answers.ts";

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

export const TRASH_ICON_PATH =
  "M9 3h6l1 2h4v2H4V5h4l1-2ZM5 8h14l-1 12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 8Z";

export const GROUP_REMOVE_LABEL = "Verwijderen";

export const GROUP_REMOVE_CANCEL_LABEL = "Annuleren";

export const GROUP_REMOVE_CONFIRM_MESSAGE =
  "De ingevulde gegevens gaan verloren. Dit kun je niet ongedaan maken.";

export const GROUP_ADD_LABEL = "Toevoegen";

export const GROUP_DEFAULT_MAX = 10;

export const GROUP_DEFAULT_COLUMNS = 2;

export const GROUP_FOCUS = {
  newInstance: "new-instance",
  controls: "controls",
  removeInstance: "remove-instance",
} as const;

export const GROUP_ITEM_LABELS: Record<string, string> = {
  languages: "Taal",
  certificates: "Certificaat",
};

export function groupItemLabel(qid: string, label: string): string {
  return GROUP_ITEM_LABELS[qid] ?? label;
}

export function groupInstanceTitle(label: string, position: number): string {
  return `${label} ${position}`;
}

export function groupRemoveAriaLabel(label: string, position: number): string {
  return `${label} ${position} verwijderen`;
}

export function groupRemoveConfirmTitle(
  label: string,
  position: number,
): string {
  return `${groupInstanceTitle(label, position)} verwijderen?`;
}

export const RATING_CLEAR_LABEL = "Wissen";

export const REQUIRED_MARKER = "*";

export const REQUIRED_MARKER_TEXT = "verplicht";

export const LICENCE_QID = "basics.driversLicense";

export const LICENCE_DETAILS_QID = "basics.driversLicenseDetails";

export const CONDITIONAL_VISIBILITY_RULES = [
  {
    qid: LICENCE_DETAILS_QID,
    dependsOn: LICENCE_QID,
    hiddenWhen: ANSWER_NO,
  },
] as const;
