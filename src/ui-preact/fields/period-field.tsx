import { ARIA_ROLE } from "../../constants/ui.ts";
import { PERIOD_ID_PREFIX } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type {
  AnswerFieldProps,
  PeriodDraft,
  PeriodEndpointDraft,
} from "../../types/ui/fields.ts";
import { CheckboxInput } from "../primitives/checkbox-input.tsx";
import { useLocalMirror } from "../use-local-mirror.ts";
import { cardTitleId, prefixedFieldId } from "./field-identity.ts";
import { PeriodEndpointField } from "./period-endpoint-field.tsx";
import {
  periodReport,
  periodShapeFromValue,
  samePeriodDraft,
} from "./period-shape.ts";

function periodEndpointChange(
  key: "van" | "tot",
  draft: PeriodDraft,
  apply: (next: PeriodDraft) => void,
) {
  return (endpoint: PeriodEndpointDraft) =>
    apply({ ...draft, [key]: endpoint });
}

function hedenToggle(
  draft: PeriodDraft,
  apply: (next: PeriodDraft) => void,
) {
  return (checked: boolean) => apply({ ...draft, heden: checked });
}

export function PeriodField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const base = prefixedFieldId(PERIOD_ID_PREFIX, scope, question.qid);
  const titleId = cardTitleId(scope, question.qid);
  const mirror = useLocalMirror(periodShapeFromValue(value), samePeriodDraft);
  const draft = mirror.local;

  const apply = (next: PeriodDraft) => {
    const report = periodReport(question, next);
    mirror.update(next, periodShapeFromValue(report));
    onAnswer(question.qid, report);
  };

  const hedenId = `${base}-heden`;

  return (
    <div class="period" role={ARIA_ROLE.group} aria-labelledby={titleId}>
      <PeriodEndpointField
        baseId={`${base}-van`}
        titleId={titleId}
        label={strings.fields.periodVanLabel}
        endpoint={draft.van}
        onChange={periodEndpointChange("van", draft, apply)}
      />
      <PeriodEndpointField
        baseId={`${base}-tot`}
        titleId={titleId}
        label={strings.fields.periodTotLabel}
        endpoint={draft.tot}
        disabled={draft.heden}
        onChange={periodEndpointChange("tot", draft, apply)}
      />
      <label class="choice period-heden" for={hedenId}>
        <CheckboxInput
          id={hedenId}
          checked={draft.heden}
          ariaLabelledby={`${titleId} ${hedenId}-label`}
          onToggle={hedenToggle(draft, apply)}
        />
        <span id={`${hedenId}-label`}>
          {strings.fields.periodHedenLabel}
        </span>
      </label>
    </div>
  );
}
