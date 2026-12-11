import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { isRequiredQuestion } from "../application/step-validation.ts";
import { allowsCustomAnswers, allowsRepetition } from "../question-defaults.ts";
import { contentLines, joinLines } from "../text-lines.ts";
import { EDITOR_COPY } from "../constants/editor.ts";

import { QUESTION_TYPES, TRANSFORM } from "../constants/questions.ts";
import {
  isGroup,
  isOptionQuestion,
  isPicklist,
  isTextarea,
} from "../question-type.ts";
import type { Question } from "../types/questions.ts";
import type {
  EditorQuestionProps,
  QuestionLocation,
} from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import {
  EditorCheckbox,
  EditorGrid,
  EditorMeta,
  EditorSelect,
  EditorTextArea,
  EditorTextInput,
} from "./editor-fields.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function update(
  props: EditorQuestionProps,
  change: (question: Question) => void,
): void {
  props.controller.updateQuestion(props.location, change);
}

function typeOptions() {
  return QUESTION_TYPES.map((type) => ({ value: type, label: type }));
}

function transformOptions() {
  return [
    { value: "", label: "Gewone tekst" },
    { value: TRANSFORM.lines, label: "Losse punten" },
    {
      value: TRANSFORM.skills,
      label: "Vaardigheden (elke regel wordt er een)",
    },
  ];
}

function optionalText(
  props: EditorQuestionProps,
  label: string,
  key: "help" | "placeholder",
) {
  return (
    <EditorTextInput
      label={label}
      value={props.question[key] ?? ""}
      onInput={(value) =>
        update(props, (question) => {
          if (value) question[key] = value;
          else delete question[key];
        })}
    />
  );
}

function typeSpecificFields(props: EditorQuestionProps) {
  const question = props.question;
  if (isGroup(question.type)) {
    return (
      <>
        <EditorTextInput
          label="Maximaal aantal items"
          value={String(question.max ?? "")}
          onInput={(value) =>
            update(props, (current) => {
              const number = Number(value);
              if (Number.isFinite(number) && number > 0) current.max = number;
              else delete current.max;
            })}
        />
        <EditorTextInput
          label="Tekst op de toevoegknop"
          value={question.addLabel ?? ""}
          onInput={(value) =>
            update(props, (current) => {
              if (value) current.addLabel = value;
              else delete current.addLabel;
            })}
        />
        <EditorCheckbox
          label="Herhaalbaar (meerdere items)"
          checked={allowsRepetition(question)}
          onChange={(checked) =>
            update(props, (current) => {
              current.repeatable = checked;
            })}
        />
      </>
    );
  }
  if (isOptionQuestion(question.type)) {
    return (
      <>
        <EditorTextArea
          label="Opties (één per regel)"
          value={joinLines(question.options ?? [])}
          onInput={(value) =>
            update(props, (current) => {
              current.options = contentLines(value);
            })}
        />
        {isPicklist(question.type)
          ? (
            <EditorCheckbox
              label="Eigen toevoeging toestaan"
              checked={allowsCustomAnswers(question)}
              onChange={(checked) =>
                update(props, (current) => {
                  current.allowCustom = checked;
                })}
            />
          )
          : null}
      </>
    );
  }
  if (isTextarea(question.type)) {
    return (
      <EditorSelect
        label="Elke regel als"
        value={question.transform ?? ""}
        options={transformOptions()}
        onChange={(value) =>
          update(props, (current) => {
            if (value === TRANSFORM.lines || value === TRANSFORM.skills) {
              current.transform = value;
            } else delete current.transform;
          })}
      />
    );
  }
  return null;
}

function childLocation(
  location: QuestionLocation,
  index: number,
): QuestionLocation {
  return {
    stepIndex: location.stepIndex,
    questionPath: [...location.questionPath, index],
  };
}

function removeQuestion(props: EditorQuestionProps): void {
  if (!confirm(`Vraag "${props.question.label}" verwijderen?`)) return;
  props.controller.removeQuestion(props.location);
}

export function EditorQuestion(props: EditorQuestionProps) {
  const question = props.question;
  const children = question.questions ?? [];
  return (
    <details class="editor-question">
      <summary>
        <div class="editor-question-head">
          <strong>
            <CvText text={question.label || "(geen label)"} />
          </strong>
          <EditorMeta>{question.qid} · {question.type}</EditorMeta>
          <TextButton
            label={EDITOR_COPY.removeQuestion}
            ariaLabel="Vraag verwijderen"
            iconPath={TRASH_ICON_PATH}
            onClick={() => removeQuestion(props)}
          />
        </div>
      </summary>
      <EditorGrid>
        <EditorTextInput
          label="Label (de vraagtekst)"
          value={question.label}
          onInput={(value) =>
            update(props, (current) => {
              current.label = value;
            })}
        />
        <EditorTextInput
          label="qid (stabiel, nooit hergebruiken)"
          value={question.qid}
          onInput={(value) =>
            update(props, (current) => {
              current.qid = value.trim();
            })}
        />
        <EditorSelect
          label="Type"
          value={question.type}
          options={typeOptions()}
          onChange={(value) =>
            props.controller.changeQuestionType(
              props.location,
              value as Question["type"],
            )}
        />
        <EditorTextInput
          label="Pad in de CV-gegevens (bijv. basics.name)"
          value={question.map ?? ""}
          onInput={(value) =>
            update(props, (current) => {
              current.map = value.trim();
            })}
        />
        {optionalText(props, "Hulptekst", "help")}
        {optionalText(props, "Placeholder", "placeholder")}
        {typeSpecificFields(props)}
        <EditorCheckbox
          label="Verplicht"
          checked={isRequiredQuestion(question)}
          onChange={(checked) =>
            update(props, (current) => {
              current.required = checked;
            })}
        />
      </EditorGrid>
      {isGroup(question.type)
        ? (
          <div class="editor-children">
            <p class="editor-hint">Vragen in deze groep:</p>
            {children.map((child, index) => (
              <EditorQuestion
                key={index}
                question={child}
                location={childLocation(props.location, index)}
                controller={props.controller}
              />
            ))}
            <TextButton
              label={EDITOR_COPY.addChildQuestion}
              iconPath={ADD_ICON_PATH}
              onClick={() =>
                props.controller.addQuestion(
                  props.location.stepIndex,
                  props.location.questionPath,
                )}
            />
          </div>
        )
        : null}
    </details>
  );
}
