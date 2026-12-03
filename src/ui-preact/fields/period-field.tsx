import {
  PERIOD_HEDEN_LABEL,
  PERIOD_ID_PREFIX,
  PERIOD_TOT_LABEL,
  PERIOD_VAN_LABEL,
} from "../../constants/fields.ts";
import type { AnswerFieldProps, PeriodDraft } from "../../types/ui/fields.ts";
import { CheckboxInput } from "../primitives/checkbox-input.tsx";
import { useLocalMirror } from "../use-local-mirror.ts";
import { cardTitleId, prefixedFieldId } from "./field-identity.ts";
import {
  periodReport,
  periodShapeFromValue,
  samePeriodDraft,
} from "./period-shape.ts";

export function PeriodField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const base = prefixedFieldId(PERIOD_ID_PREFIX, scope, question.qid);
  const titleId = cardTitleId(scope, question.qid);
  const mirror = useLocalMirror(periodShapeFromValue(value), samePeriodDraft);
  const draft = mirror.local;

  const apply = (next: PeriodDraft) => {
    const report = periodReport(next);
    mirror.update(next, periodShapeFromValue(report));
    onAnswer(question.qid, report);
  };

  const vanId = `${base}-van`;
  const totId = `${base}-tot`;
  const hedenId = `${base}-heden`;

  return (
    <div class="period" role="group" aria-labelledby={titleId}>
      <label class="field" for={vanId}>
        <span id={`${vanId}-label`} class="field-label">
          {PERIOD_VAN_LABEL}
        </span>
        <input
          id={vanId}
          type="date"
          autocomplete="off"
          aria-labelledby={`${titleId} ${vanId}-label`}
          value={draft.van}
          onInput={(event) =>
            apply({ ...draft, van: event.currentTarget.value })}
        />
      </label>
      <label class="field" for={totId}>
        <span id={`${totId}-label`} class="field-label">
          {PERIOD_TOT_LABEL}
        </span>
        <input
          id={totId}
          type="date"
          autocomplete="off"
          aria-labelledby={`${titleId} ${totId}-label`}
          value={draft.tot}
          disabled={draft.heden}
          onInput={(event) =>
            apply({ ...draft, tot: event.currentTarget.value })}
        />
      </label>
      <label class="choice period-heden" for={hedenId}>
        <CheckboxInput
          id={hedenId}
          checked={draft.heden}
          ariaLabelledby={`${titleId} ${hedenId}-label`}
          onToggle={(checked) => apply({ ...draft, heden: checked })}
        />
        <span id={`${hedenId}-label`}>{PERIOD_HEDEN_LABEL}</span>
      </label>
    </div>
  );
}
