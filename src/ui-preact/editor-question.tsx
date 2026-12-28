import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { isRequiredQuestion } from "../application/step-validation.ts";
import { allowsCustomAnswers, allowsRepetition } from "../question-defaults.ts";
import { hasContent, isPresent, orElse, orEmpty } from "../guards.ts";
import { localisedGet } from "../locales.ts";
import { QUESTION_TYPES, TRANSFORM } from "../constants/questions.ts";
import { isTransform } from "../question-transform.ts";
import {
  isGroup,
  isOptionQuestion,
  isPicklist,
  isQuestionType,
  isTextarea,
} from "../question-type.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { useStrings } from "./locale-context.ts";
import type { Question } from "../types/questions.ts";
import type { LocalisedText, UiStrings } from "../types/locale.ts";
import type {
  AllowCustomToggleProps,
  EditorQuestionProps,
  GroupChildrenProps,
  QuestionEditorController,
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
import { Actions } from "./primitives/actions.tsx";
import { EditorDisclosure } from "./editor-disclosure.tsx";
import {
  EditorRemoveDialog,
  useEditorRemoveConfirmation,
} from "./editor-remove-confirmation.tsx";

function update(
  props: EditorQuestionProps,
  change: (question: Question) => void,
): void {
  props.controller.updateQuestion(props.location, change);
}

function labelFieldChange(props: EditorQuestionProps) {
  return (value: LocalisedText | undefined) =>
    update(props, (current) => {
      if (isPresent(value)) current.label = value;
    });
}

function localisedFieldChange(
  props: EditorQuestionProps,
  key: "help" | "placeholder" | "addLabel",
) {
  return (value: LocalisedText | undefined) =>
    update(props, (current) => {
      if (isPresent(value)) current[key] = value;
      else delete current[key];
    });
}

function trimmedFieldChange(
  props: EditorQuestionProps,
  key: "qid" | "map",
) {
  return (value: string) =>
    update(props, (current) => {
      current[key] = value.trim();
    });
}

function checkedFieldChange(
  props: EditorQuestionProps,
  key: "repeatable" | "required" | "allowCustom",
) {
  return (checked: boolean) =>
    update(props, (current) => {
      current[key] = checked;
    });
}

function maxItemsFieldChange(props: EditorQuestionProps) {
  return (value: string) =>
    update(props, (current) => {
      const number = Number(value);
      if (Number.isFinite(number) && number > 0) current.max = number;
      else delete current.max;
    });
}

function optionsFieldChange(props: EditorQuestionProps) {
  return (options: LocalisedText[]) =>
    update(props, (current) => {
      current.options = options;
    });
}

function transformFieldChange(props: EditorQuestionProps) {
  return (value: string) =>
    update(props, (current) => {
      if (isTransform(value)) current.transform = value;
      else delete current.transform;
    });
}

function typeFieldChange(props: EditorQuestionProps) {
  return function changeType(value: string) {
    if (!isQuestionType(value)) return;
    props.controller.changeQuestionType(props.location, value);
  };
}

function summaryText(label: string, strings: UiStrings): string {
  return hasContent(label) ? label : strings.editor.noLabel;
}

function addChildQuestion(
  location: QuestionLocation,
  controller: QuestionEditorController,
) {
  return () =>
    controller.addQuestion(location.stepIndex, location.questionPath);
}

function removeQuestionAt(
  location: QuestionLocation,
  controller: QuestionEditorController,
) {
  return function removeQuestion() {
    controller.removeQuestion(location);
  };
}

function AllowCustomToggle({ question, onChange }: AllowCustomToggleProps) {
  const strings = useStrings();
  if (!isPicklist(question.type)) return null;
  return (
    <EditorCheckbox
      label={strings.editor.allowCustomLabel}
      checked={allowsCustomAnswers(question)}
      onChange={onChange}
    />
  );
}

function maxItemsText(question: Question): string {
  return isPresent(question.max) ? String(question.max) : "";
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
          value={maxItemsText(question)}
          onInput={maxItemsFieldChange(props)}
        />
        <EditorLocalisedInput
          label={strings.editor.addLabelLabel}
          text={question.addLabel}
          optional
          onChange={localisedFieldChange(props, "addLabel")}
        />
        <EditorCheckbox
          label={strings.editor.repeatableLabel}
          checked={allowsRepetition(question)}
          onChange={checkedFieldChange(props, "repeatable")}
        />
      </>
    );
  }
  if (isOptionQuestion(question.type)) {
    return (
      <>
        <EditorOptionsInput
          options={orEmpty(question.options)}
          onChange={optionsFieldChange(props)}
        />
        <AllowCustomToggle
          question={question}
          onChange={checkedFieldChange(props, "allowCustom")}
        />
      </>
    );
  }
  if (isTextarea(question.type)) {
    return (
      <EditorSelect
        label={strings.editor.transformLabel}
        value={orElse(question.transform, "")}
        options={transformOptions(strings)}
        onChange={transformFieldChange(props)}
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

function GroupChildren(
  { visible, questions, location, controller }: GroupChildrenProps,
) {
  const strings = useStrings();
  if (!visible) return null;
  return (
    <div class="editor-children">
      <p class="editor-hint">{strings.editor.groupChildrenHint}</p>
      {questions.map((child, index) => (
        <EditorQuestion
          key={controller.questionKey(childLocation(location, index))}
          question={child}
          location={childLocation(location, index)}
          controller={controller}
        />
      ))}
      <TextButton
        label={strings.editor.addChildQuestion}
        iconPath={ADD_ICON_PATH}
        onClick={addChildQuestion(location, controller)}
      />
    </div>
  );
}

export function EditorQuestion(props: EditorQuestionProps) {
  const strings = useStrings();
  const { canonical } = useEditorLocales();
  const removal = useEditorRemoveConfirmation(
    removeQuestionAt(props.location, props.controller),
  );

  const question = props.question;
  const children = orEmpty(question.questions);
  const summaryLabel = localisedGet(question.label, canonical, canonical);
  const displayLabel = summaryText(summaryLabel, strings);

  return (
    <details class="editor-question">
      <summary>
        <EditorDisclosure />
        <div class="editor-question-head">
          <h3>
            <CvText text={displayLabel} />
          </h3>
          <EditorMeta>
            {strings.editor.questionMetaText(question.qid, question.type)}
          </EditorMeta>
        </div>
      </summary>
      <EditorGrid>
        <EditorLocalisedInput
          label={strings.editor.questionLabelLabel}
          text={question.label}
          onChange={labelFieldChange(props)}
        />
        <EditorTextInput
          label={strings.editor.qidLabel}
          value={question.qid}
          onInput={trimmedFieldChange(props, "qid")}
        />
        <EditorSelect
          label={strings.editor.typeLabel}
          value={question.type}
          options={typeOptions(strings)}
          onChange={typeFieldChange(props)}
        />
        <EditorTextInput
          label={strings.editor.mapLabel}
          value={orElse(question.map, "")}
          onInput={trimmedFieldChange(props, "map")}
        />
        <EditorLocalisedInput
          label={strings.editor.helpLabel}
          text={question.help}
          optional
          onChange={localisedFieldChange(props, "help")}
        />
        <EditorLocalisedInput
          label={strings.editor.placeholderLabel}
          text={question.placeholder}
          optional
          onChange={localisedFieldChange(props, "placeholder")}
        />
        {typeSpecificFields(props, strings)}
        <EditorCheckbox
          label={strings.editor.requiredLabel}
          checked={isRequiredQuestion(question)}
          onChange={checkedFieldChange(props, "required")}
        />
      </EditorGrid>
      <GroupChildren
        visible={isGroup(question.type)}
        questions={children}
        location={props.location}
        controller={props.controller}
      />
      <Actions>
        <TextButton
          label={strings.editor.removeQuestion}
          ariaLabel={strings.editor.removeQuestionAriaLabel(
            displayLabel,
            question.qid,
          )}
          iconPath={TRASH_ICON_PATH}
          onClick={removal.request}
        />
      </Actions>
      <EditorRemoveDialog
        confirmation={removal}
        title={strings.editor.confirmRemoveQuestion(displayLabel)}
        confirmLabel={strings.editor.removeQuestion}
      />
    </details>
  );
}
