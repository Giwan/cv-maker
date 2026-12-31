import { useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { PERIOD_ID_PREFIX } from "../../constants/fields.ts";
import {
  CALENDAR_TODAY_ICON_PATH,
  EVENT_ICON_PATH,
  SCHEDULE_ICON_PATH,
} from "../../constants/icons.ts";
import { useStrings } from "../locale-context.ts";
import type { UiStrings } from "../../types/locale.ts";
import type {
  AnswerFieldProps,
  PeriodDraft,
  PeriodEndpointDraft,
  PeriodHedenFieldProps,
} from "../../types/ui/fields.ts";
import { CheckboxInput } from "../primitives/checkbox-input.tsx";
import { Icon } from "../primitives/icon.tsx";
import { LocalStatus } from "../primitives/local-status.tsx";
import { useLocalMirror } from "../use-local-mirror.ts";
import {
  cardTitleId,
  helpDescribedBy,
  prefixedFieldId,
} from "./field-identity.ts";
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
  strings: UiStrings,
  announce: (text: string) => void,
) {
  return (checked: boolean) => {
    apply({ ...draft, heden: checked });
    announce(strings.fields.periodHedenAnnouncement(checked));
  };
}

function PeriodHedenField(
  { id, titleId, checked, onToggle }: PeriodHedenFieldProps,
) {
  const strings = useStrings();
  const labelId = `${id}-label`;
  return (
    <label class="choice period-heden" for={id}>
      <span id={labelId} class="period-row__label">
        <Icon
          path={SCHEDULE_ICON_PATH}
          size={18}
          className="period-row__icon"
        />
        <span>{strings.fields.periodHedenLabel}</span>
      </span>
      <CheckboxInput
        id={id}
        checked={checked}
        ariaLabelledby={`${titleId} ${labelId}`}
        onToggle={onToggle}
      />
      <span class="period-switch" aria-hidden="true" />
    </label>
  );
}

export function PeriodField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const mirror = useLocalMirror(periodShapeFromValue(value), samePeriodDraft);
  const [announcement, setAnnouncement] = useState("");
  const base = prefixedFieldId(PERIOD_ID_PREFIX, scope, question.qid);
  const titleId = cardTitleId(scope, question.qid);
  const draft = mirror.local;

  const apply = (next: PeriodDraft) => {
    const report = periodReport(question, next);
    mirror.update(next, periodShapeFromValue(report));
    onAnswer(question.qid, report);
  };

  const hedenId = `${base}-heden`;

  return (
    <>
      <div
        class="period"
        role={ARIA_ROLE.group}
        aria-labelledby={titleId}
        aria-describedby={helpDescribedBy(question, scope)}
      >
        <PeriodEndpointField
          baseId={`${base}-van`}
          titleId={titleId}
          label={strings.fields.periodVanLabel}
          iconPath={CALENDAR_TODAY_ICON_PATH}
          endpoint={draft.van}
          onChange={periodEndpointChange("van", draft, apply)}
        />
        <PeriodHedenField
          id={hedenId}
          titleId={titleId}
          checked={draft.heden}
          onToggle={hedenToggle(draft, apply, strings, setAnnouncement)}
        />
        <PeriodEndpointField
          baseId={`${base}-tot`}
          titleId={titleId}
          label={strings.fields.periodTotLabel}
          iconPath={EVENT_ICON_PATH}
          endpoint={draft.tot}
          hidden={draft.heden}
          onChange={periodEndpointChange("tot", draft, apply)}
        />
      </div>
      <LocalStatus text={announcement} />
    </>
  );
}
