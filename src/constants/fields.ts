import { ANSWER_NO } from "./answers.ts";

export const AUTOCOMPLETE_OFF = "off";

export const AUTOCOMPLETE_GIVEN_NAME = "given-name";

export const AUTOCOMPLETE_FAMILY_NAME = "family-name";

export const AUTOCOMPLETE_ORGANIZATION_TITLE = "organization-title";

export const AUTOCOMPLETE_TEL = "tel";

export const AUTOCOMPLETE_EMAIL = "email";

export const AUTOCOMPLETE_ADDRESS_LEVEL2 = "address-level2";

export const NAME_PART_SEPARATOR = " ";

export const FIELD_ID_PREFIX = "veld";

export const FIELD_TITLE_ID_PREFIX = "titel";

export const FIELD_ERROR_SUFFIX = "fout";

export const FIELD_HELP_SUFFIX = "help";

export const FIELD_LABEL_SUFFIX = "label";

export const LAST_NAME_ID_SUFFIX = "last";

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

export const GROUP_DEFAULT_MAX = 10;

export const GROUP_DEFAULT_COLUMNS = 2;

export const GROUP_FOCUS = {
  newInstance: "new-instance",
  controls: "controls",
  removeInstance: "remove-instance",
} as const;

export const LICENCE_QID = "basics.driversLicense";

export const LICENCE_DETAILS_QID = "basics.driversLicenseDetails";

export const CONDITIONAL_VISIBILITY_RULES = [
  {
    qid: LICENCE_DETAILS_QID,
    dependsOn: LICENCE_QID,
    hiddenWhen: ANSWER_NO,
  },
] as const;
