import { orElse } from "../../guards.ts";
import { AUTOCOMPLETE_OFF } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type {
  AnswerFieldProps,
  TextFieldLabelProps,
} from "../../types/ui/fields.ts";
import { answerInput } from "./answer-input.ts";
import {
  cardTitleId,
  fieldInputId,
  fieldLabelId,
  helpDescribedBy,
} from "./field-identity.ts";
import { stringValue } from "./string-value.ts";
import { IconFieldLabel } from "./icon-field-label.tsx";
import { contactAutocomplete, contactFieldIconPath } from "./contact-layout.ts";

function TextFieldLabel(
  { question, inputId, contact = false }: TextFieldLabelProps,
) {
  if (!contact) return null;
  return (
    <IconFieldLabel
      id={fieldLabelId(inputId)}
      label={question.label}
      iconPath={contactFieldIconPath(question)}
    />
  );
}

function inputAutocomplete(
  contact: boolean,
  question: AnswerFieldProps["question"],
): string {
  if (!contact) return AUTOCOMPLETE_OFF;
  return orElse(contactAutocomplete(question), AUTOCOMPLETE_OFF);
}

function inputLabelledBy(
  contact: boolean,
  scope: string,
  qid: string,
  inputId: string,
): string {
  return contact ? fieldLabelId(inputId) : cardTitleId(scope, qid);
}

export function TextField(
  { question, value, onAnswer, scope = "", contact = false }: AnswerFieldProps,
) {
  const strings = useStrings();
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <TextFieldLabel
        question={question}
        inputId={id}
        contact={contact}
      />
      <input
        id={id}
        type="text"
        placeholder={orElse(
          question.placeholder,
          strings.fields.answerPlaceholder,
        )}
        inputmode={question.inputMode}
        maxlength={question.maxLength}
        autocomplete={inputAutocomplete(contact, question)}
        aria-labelledby={inputLabelledBy(contact, scope, question.qid, id)}
        aria-describedby={helpDescribedBy(question, scope)}
        value={stringValue(value)}
        onInput={answerInput(question.qid, onAnswer)}
      />
    </label>
  );
}
