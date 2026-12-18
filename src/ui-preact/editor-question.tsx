import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { isRequiredQuestion } from "../application/step-validation.ts";
import { allowsCustomAnswers, allowsRepetition } from "../question-defaults.ts";
import { hasContent, isPresent } from "../guards.ts";
import { localisedGet } from "../locales.ts";
import { QUESTION_TYPES, TRANSFORM } from "../constants/questions.ts";
import { isTransform } from "../question-transform.ts";
import {
  isGroup,
  isOptionQuestion,
  isPicklist,
  isTextarea,
} from "../question-type.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { useStrings } from "./locale-context.ts";
import type { Question } from "../types/questions.ts";
import type { UiStrings } from "../types/locale.ts";
import type {
  EditorQuestionProps,
  QuestionLocation,
} from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import {
  EditorCheckbox,
  EditorGrid,
  EditorLocalisedInput,
  EditorMeta,
  EditorOptionsInput,
  EditorSelect,
  EditorTextInput,
} from "./editor-fields.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function update(
  props: EditorQuestionProps,
  change: (question: Question) => void,
): void {
  props.controller.updateQuestion(props.location, change);
}

function typeSpecificFields(
  props: EditorQuestionProps,
  strings: UiStrings,
) {
  const question = props.question;
  if (isGroup(question.type)) {
    return (
      <>
        <EditorTextInput
          label={strings.editor.maxItemsLabel}
          value={String(question.max ?? "")}
          onInput={(value) =>
            update(props, (current) => {
              const number = Number(value);
              if (Number.isFinite(number) && number > 0) current.max = number;
              else delete current.max;
            })}
        />
        <EditorLocalisedInput
          label={strings.editor.addLabelLabel}
          text={question.addLabel}
          optional
          onChange={(value) =>
            update(props, (current) => {
              if (isPresent(value)) current.addLabel = value;
              else delete current.addLabel;
            })}
        />
        <EditorCheckbox
          label={strings.editor.repeatableLabel}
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
        <EditorOptionsInput
          options={question.options ?? []}
          onChange={(options) =>
            update(props, (current) => {
              current.options = options;
            })}
        />
        {isPicklist(question.type)
          ? (
            <EditorCheckbox
              label={strings.editor.allowCustomLabel}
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
        label={strings.editor.transformLabel}
        value={question.transform ?? ""}
        options={transformOptions(strings)}
        onChange={(value) =>
          update(props, (current) => {
            if (isTransform(value)) current.transform = value;
            else delete current.transform;
          })}
      />
    );
  }
  return null;
}

function transformOptions(strings: UiStrings) {
  return [
    { value: "", label: strings.editor.transformNoneLabel },
    { value: TRANSFORM.lines, label: strings.editor.transformLinesLabel },
    {
      value: TRANSFORM.skills,
      label: strings.editor.transformSkillsLabel,
    },
  ];
}

function typeOptions(strings: UiStrings) {
  return QUESTION_TYPES.map((type) => ({
    value: type,
    label: strings.editor.questionTypeLabels[type],
  }));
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

export function EditorQuestion(props: EditorQuestionProps) {
  const strings = useStrings();
  const { canonical } = useEditorLocales();
  const question = props.question;
  const children = question.questions ?? [];
  const summaryLabel = localisedGet(question.label, canonical, canonical);
  return (
    <details class="editor-question">
      <summary>
        <div class="editor-question-head">
          <strong>
            <CvText
              text={hasContent(summaryLabel)
                ? summaryLabel
                : strings.editor.noLabel}
            />
          </strong>
          <EditorMeta>{question.qid} · {question.type}</EditorMeta>
          <TextButton
            label={strings.editor.removeQuestion}
            ariaLabel={strings.editor.removeQuestionAriaLabel}
            iconPath={TRASH_ICON_PATH}
            onClick={() => {
              const label = localisedGet(
                question.label,
                canonical,
                canonical,
              );
              if (!confirm(strings.editor.confirmRemoveQuestion(label))) return;
              props.controller.removeQuestion(props.location);
            }}
          />
        </div>
      </summary>
      <EditorGrid>
        <EditorLocalisedInput
          label={strings.editor.questionLabelLabel}
          text={question.label}
          onChange={(value) =>
            update(props, (current) => {
              if (isPresent(value)) current.label = value;
            })}
        />
        <EditorTextInput
          label={strings.editor.qidLabel}
          value={question.qid}
          onInput={(value) =>
            update(props, (current) => {
              current.qid = value.trim();
            })}
        />
        <EditorSelect
          label={strings.editor.typeLabel}
          value={question.type}
          options={typeOptions(strings)}
          onChange={(value) =>
            props.controller.changeQuestionType(
              props.location,
              value as Question["type"],
            )}
        />
        <EditorTextInput
          label={strings.editor.mapLabel}
          value={question.map ?? ""}
          onInput={(value) =>
            update(props, (current) => {
              current.map = value.trim();
            })}
        />
        <EditorLocalisedInput
          label={strings.editor.helpLabel}
          text={question.help}
          optional
          onChange={(value) =>
            update(props, (current) => {
              if (isPresent(value)) current.help = value;
              else delete current.help;
            })}
        />
        <EditorLocalisedInput
          label={strings.editor.placeholderLabel}
          text={question.placeholder}
          optional
          onChange={(value) =>
            update(props, (current) => {
              if (isPresent(value)) current.placeholder = value;
              else delete current.placeholder;
            })}
        />
        {typeSpecificFields(props, strings)}
        <EditorCheckbox
          label={strings.editor.requiredLabel}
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
            <p class="editor-hint">{strings.editor.groupChildrenHint}</p>
            {children.map((child, index) => (
              <EditorQuestion
                key={index}
                question={child}
                location={childLocation(props.location, index)}
                controller={props.controller}
              />
            ))}
            <TextButton
              label={strings.editor.addChildQuestion}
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
