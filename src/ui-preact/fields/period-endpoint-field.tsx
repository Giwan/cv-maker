import {
  AUTOCOMPLETE_OFF,
  DEFAULT_YEAR_PLACEHOLDER,
  MONTH_OPTIONS,
  NUMERIC_INPUT_MODE,
  PERIOD_MONTH_LABEL,
  PERIOD_YEAR_LABEL,
  YEAR_INPUT_LENGTH,
  YEAR_PATTERN,
} from "../../constants/fields.ts";
import type { PeriodEndpointFieldProps } from "../../types/ui/fields.ts";
import { digitsOnly } from "./digits-only.ts";
import { FieldLabel } from "../primitives/field-label.tsx";
import { VisuallyHidden } from "../primitives/visually-hidden.tsx";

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
  const labelId = `${baseId}-label`;
  const monthId = `${baseId}-maand`;
  const yearId = `${baseId}-jaar`;
  return (
    <div class="period-endpoint">
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <div class="period-endpoint-inputs">
        <label class="field period-month" for={monthId}>
          <VisuallyHidden id={`${monthId}-label`}>
            {PERIOD_MONTH_LABEL}
          </VisuallyHidden>
          <select
            id={monthId}
            autocomplete={AUTOCOMPLETE_OFF}
            disabled={disabled}
            aria-labelledby={`${titleId} ${labelId} ${monthId}-label`}
            value={endpoint.month}
            onChange={(event) =>
              onChange({ ...endpoint, month: event.currentTarget.value })}
          >
            <option value="">{PERIOD_MONTH_LABEL}</option>
            {MONTH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label class="field period-year" for={yearId}>
          <VisuallyHidden id={`${yearId}-label`}>
            {PERIOD_YEAR_LABEL}
          </VisuallyHidden>
          <input
            id={yearId}
            type="text"
            inputmode={NUMERIC_INPUT_MODE}
            pattern={YEAR_PATTERN}
            maxlength={YEAR_INPUT_LENGTH}
            placeholder={DEFAULT_YEAR_PLACEHOLDER}
            autocomplete={AUTOCOMPLETE_OFF}
            disabled={disabled}
            aria-labelledby={`${titleId} ${labelId} ${yearId}-label`}
            value={endpoint.year}
            onInput={(event) =>
              onChange({
                ...endpoint,
                year: digitsOnly(event.currentTarget.value),
              })}
          />
        </label>
      </div>
    </div>
  );
}
