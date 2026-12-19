import {
  AUTOCOMPLETE_OFF,
  NUMERIC_INPUT_MODE,
  YEAR_INPUT_LENGTH,
  YEAR_PATTERN,
} from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type {
  PeriodEndpointDraft,
  PeriodEndpointFieldProps,
} from "../../types/ui/fields.ts";
import { digitsOnly } from "./digits-only.ts";
import { controlValue } from "../dom-events.ts";
import { FieldLabel } from "../primitives/field-label.tsx";
import { OptionItem } from "../primitives/option-item.tsx";
import { VisuallyHidden } from "../primitives/visually-hidden.tsx";

function monthInput(
  endpoint: PeriodEndpointDraft,
  onChange: (next: PeriodEndpointDraft) => void,
) {
  return controlValue((month) => onChange({ ...endpoint, month }));
}

function yearInput(
  endpoint: PeriodEndpointDraft,
  onChange: (next: PeriodEndpointDraft) => void,
) {
  return controlValue((year) =>
    onChange({ ...endpoint, year: digitsOnly(year) })
  );
}

export function PeriodEndpointField(
  {
    baseId,
    titleId,
    label,
    endpoint,
    disabled = false,
    onChange,
  }: PeriodEndpointFieldProps,
) {
  const strings = useStrings();
  const labelId = `${baseId}-label`;
  const monthId = `${baseId}-maand`;
  const yearId = `${baseId}-jaar`;
  return (
    <div class="period-endpoint">
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <div class="period-endpoint-inputs">
        <label class="field period-month" for={monthId}>
          <VisuallyHidden id={`${monthId}-label`}>
            {strings.fields.periodMonthLabel}
          </VisuallyHidden>
          <select
            id={monthId}
            autocomplete={AUTOCOMPLETE_OFF}
            disabled={disabled}
            aria-labelledby={`${titleId} ${labelId} ${monthId}-label`}
            value={endpoint.month}
            onChange={monthInput(endpoint, onChange)}
          >
            <option value="">{strings.fields.periodMonthLabel}</option>
            {strings.fields.monthOptions.map((option) => (
              <OptionItem key={option.value} option={option} />
            ))}
          </select>
        </label>
        <label class="field period-year" for={yearId}>
          <VisuallyHidden id={`${yearId}-label`}>
            {strings.fields.periodYearLabel}
          </VisuallyHidden>
          <input
            id={yearId}
            type="text"
            inputmode={NUMERIC_INPUT_MODE}
            pattern={YEAR_PATTERN}
            maxlength={YEAR_INPUT_LENGTH}
            placeholder={strings.fields.yearPlaceholder}
            autocomplete={AUTOCOMPLETE_OFF}
            disabled={disabled}
            aria-labelledby={`${titleId} ${labelId} ${yearId}-label`}
            value={endpoint.year}
            onInput={yearInput(endpoint, onChange)}
          />
        </label>
      </div>
    </div>
  );
}
