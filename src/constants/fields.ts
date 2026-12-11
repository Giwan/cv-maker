import { CANCEL_LABEL } from "./ui.ts";
import { ANSWER_NO } from "./answers.ts";

export const AUTOCOMPLETE_OFF = "off";

export const FIELD_ID_PREFIX = "veld";

export const FIELD_TITLE_ID_PREFIX = "titel";

export const FIELD_ERROR_SUFFIX = "fout";

export const DEFAULT_ANSWER_PLACEHOLDER = "Jouw antwoord";

export const DEFAULT_YEAR_PLACEHOLDER = "JJJJ";

export const NUMERIC_INPUT_MODE = "numeric";

export const YEAR_PATTERN = "[0-9]{4}";

export const DEFAULT_TEXTAREA_ROWS = 4;

export const YEAR_INPUT_LENGTH = 4;

export const EARLIEST_YEAR = 1950;

export const YEARS_AHEAD = 6;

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

export const PERIOD_MONTH_LABEL = "Maand";

export const PERIOD_YEAR_LABEL = "Jaar";

export const MONTH_OPTIONS = [
  { value: "01", label: "jan" },
  { value: "02", label: "feb" },
  { value: "03", label: "mrt" },
  { value: "04", label: "apr" },
  { value: "05", label: "mei" },
  { value: "06", label: "jun" },
  { value: "07", label: "jul" },
  { value: "08", label: "aug" },
  { value: "09", label: "sep" },
  { value: "10", label: "okt" },
  { value: "11", label: "nov" },
  { value: "12", label: "dec" },
] as const;

export function yearRangeErrorText(min: number, max: number): string {
  return `Vul een jaartal tussen ${min} en ${max} in.`;
}

export const UNMIGRATED_FIELD_NOTICE =
  "Dit soort veld werkt nog niet met de nieuwe weergave.";

export const GROUP_REMOVE_LABEL = "Verwijderen";

export const GROUP_REMOVE_CANCEL_LABEL = CANCEL_LABEL;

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
