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

  const applyEndpoint = (
    key: "van" | "tot",
    endpoint: PeriodEndpointDraft,
  ) => {
    apply({ ...draft, [key]: endpoint });
  };

  const hedenId = `${base}-heden`;

  return (
    <div class="period" role={ARIA_ROLE.group} aria-labelledby={titleId}>
      <PeriodEndpointField
        baseId={`${base}-van`}
        titleId={titleId}
        label={strings.fields.periodVanLabel}
        endpoint={draft.van}
        onChange={(endpoint) => applyEndpoint("van", endpoint)}
      />
      <PeriodEndpointField
        baseId={`${base}-tot`}
        titleId={titleId}
        label={strings.fields.periodTotLabel}
        endpoint={draft.tot}
        disabled={draft.heden}
        onChange={(endpoint) => applyEndpoint("tot", endpoint)}
      />
      <label class="choice period-heden" for={hedenId}>
        <CheckboxInput
          id={hedenId}
          checked={draft.heden}
          ariaLabelledby={`${titleId} ${hedenId}-label`}
          onToggle={(checked) => apply({ ...draft, heden: checked })}
        />
        <span id={`${hedenId}-label`}>
          {strings.fields.periodHedenLabel}
        </span>
      </label>
    </div>
  );
}
