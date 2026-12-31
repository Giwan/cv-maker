import {
  AUTOCOMPLETE_FAMILY_NAME,
  AUTOCOMPLETE_GIVEN_NAME,
} from "../../constants/fields.ts";
import {
  ACCOUNT_CIRCLE_ICON_PATH,
  BADGE_ICON_PATH,
} from "../../constants/icons.ts";
import { controlValue } from "../dom-events.ts";
import { useStrings } from "../locale-context.ts";
import { useLocalMirror } from "../use-local-mirror.ts";
import type {
  LocalMirror,
  NameInputProps,
  NamePart,
  NameParts,
  SetAnswer,
} from "../../types/ui/fields.ts";
import type { NameFieldProps } from "../../types/ui/fields.ts";
import {
  fieldInputId,
  fieldLabelId,
  helpDescribedBy,
  lastNameInputId,
} from "./field-identity.ts";
import { composeFullName, sameNameParts, splitFullName } from "./name-shape.ts";
import { stringValue } from "./string-value.ts";
import { IconFieldLabel } from "./icon-field-label.tsx";

function changeNamePart(
  part: NamePart,
  mirror: LocalMirror<NameParts>,
  qid: string,
  onAnswer: SetAnswer,
) {
  return controlValue((value) => {
    const local = { ...mirror.local, [part]: value };
    const reported = composeFullName(local);
    mirror.update(local, splitFullName(reported));
    onAnswer(qid, reported);
  });
}

function normalizeNameParts(mirror: LocalMirror<NameParts>): () => void {
  return () => {
    const normalized = splitFullName(composeFullName(mirror.local));
    mirror.update(normalized, normalized);
  };
}

function NameInput(
  {
    id,
    label,
    iconPath,
    autocomplete,
    value,
    describedBy,
    inputMode,
    maxLength,
    onInput,
    onBlur,
  }: NameInputProps,
) {
  const labelId = fieldLabelId(id);
  return (
    <label class="field" for={id}>
      <IconFieldLabel id={labelId} label={label} iconPath={iconPath} />
      <input
        id={id}
        type="text"
        inputmode={inputMode}
        maxlength={maxLength}
        autocomplete={autocomplete}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        value={value}
        onInput={onInput}
        onBlur={onBlur}
      />
    </label>
  );
}

export function NameField(
  { question, value, onAnswer, scope = "" }: NameFieldProps,
) {
  const strings = useStrings();
  const mirror = useLocalMirror(
    splitFullName(stringValue(value)),
    sameNameParts,
  );
  const firstId = fieldInputId(scope, question.qid);
  const lastId = lastNameInputId(firstId);
  const describedBy = helpDescribedBy(question, scope);
  const normalize = normalizeNameParts(mirror);
  return (
    <div class="name-fields">
      <NameInput
        id={firstId}
        label={strings.fields.firstNameLabel}
        iconPath={ACCOUNT_CIRCLE_ICON_PATH}
        autocomplete={AUTOCOMPLETE_GIVEN_NAME}
        value={mirror.local.first}
        describedBy={describedBy}
        inputMode={question.inputMode}
        maxLength={question.maxLength}
        onInput={changeNamePart("first", mirror, question.qid, onAnswer)}
        onBlur={normalize}
      />
      <NameInput
        id={lastId}
        label={strings.fields.lastNameLabel}
        iconPath={BADGE_ICON_PATH}
        autocomplete={AUTOCOMPLETE_FAMILY_NAME}
        value={mirror.local.last}
        describedBy={describedBy}
        inputMode={question.inputMode}
        maxLength={question.maxLength}
        onInput={changeNamePart("last", mirror, question.qid, onAnswer)}
        onBlur={normalize}
      />
    </div>
  );
}
