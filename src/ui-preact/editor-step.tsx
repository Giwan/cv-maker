import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { hasContent } from "../guards.ts";
import { localisedGet } from "../locales.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { useStrings } from "./locale-context.ts";
import type { LocalisedText } from "../types/locale.ts";
import type {
  EditorStepProps,
  QuestionEditorController,
  QuestionLocation,
} from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import {
  EditorGrid,
  EditorLocalisedInput,
  EditorMeta,
  EditorTextInput,
} from "./editor-fields.tsx";
import { EditorQuestion } from "./editor-question.tsx";
import { EditorDisclosure } from "./editor-disclosure.tsx";
import {
  EditorRemoveDialog,
  useEditorRemoveConfirmation,
} from "./editor-remove-confirmation.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { Actions } from "./primitives/actions.tsx";

function stepIdChange(
  stepIndex: number,
  controller: QuestionEditorController,
) {
  return (value: string) =>
    controller.updateStep(stepIndex, (current) => {
      current.id = value.trim();
    });
}

function stepTitleChange(
  stepIndex: number,
  controller: QuestionEditorController,
) {
  return (value: LocalisedText | undefined) =>
    controller.updateStep(stepIndex, (current) => {
      if (value !== undefined) current.title = value;
    });
}

function stepIntroChange(
  stepIndex: number,
  controller: QuestionEditorController,
) {
  return (value: LocalisedText | undefined) =>
    controller.updateStep(stepIndex, (current) => {
      if (value !== undefined) current.intro = value;
      else delete current.intro;
    });
}

function topLevelQuestionLocation(
  stepIndex: number,
  index: number,
): QuestionLocation {
  return { stepIndex, questionPath: [index] };
}

function addStepQuestion(
  stepIndex: number,
  controller: QuestionEditorController,
) {
  return () => controller.addQuestion(stepIndex);
}

function removeStepAt(
  stepIndex: number,
  controller: QuestionEditorController,
) {
  return function removeStep() {
    controller.removeStep(stepIndex);
  };
}

export function EditorStep(props: EditorStepProps) {
  const strings = useStrings();
  const { canonical } = useEditorLocales();
  const removal = useEditorRemoveConfirmation(
    removeStepAt(props.stepIndex, props.controller),
  );

  const step = props.step;
  const title = localisedGet(step.title, canonical, canonical);
  const displayTitle = hasContent(title) ? title : strings.editor.noTitle;

  return (
    <details class="editor-step" open>
      <summary>
        <EditorDisclosure />
        <h2>
          <CvText
            text={strings.editor.stepHeading(
              props.stepIndex + 1,
              displayTitle,
            )}
          />
        </h2>
        <EditorMeta>
          {strings.editor.questionCountText(step.questions.length)}
        </EditorMeta>
      </summary>
      <EditorGrid>
        <EditorTextInput
          label={strings.editor.stepIdLabel}
          value={step.id}
          onInput={stepIdChange(props.stepIndex, props.controller)}
        />
        <EditorLocalisedInput
          label={strings.editor.stepTitleLabel}
          text={step.title}
          onChange={stepTitleChange(props.stepIndex, props.controller)}
        />
        <EditorLocalisedInput
          label={strings.editor.stepIntroLabel}
          text={step.intro}
          optional
          onChange={stepIntroChange(props.stepIndex, props.controller)}
        />
      </EditorGrid>
      <div class="editor-questions">
        {step.questions.map((question, index) => (
          <EditorQuestion
            key={props.controller.questionKey(
              topLevelQuestionLocation(props.stepIndex, index),
            )}
            question={question}
            location={topLevelQuestionLocation(props.stepIndex, index)}
            controller={props.controller}
          />
        ))}
        <TextButton
          label={strings.editor.addQuestion}
          iconPath={ADD_ICON_PATH}
          onClick={addStepQuestion(props.stepIndex, props.controller)}
        />
      </div>
      <Actions>
        <TextButton
          label={strings.editor.removeStep}
          ariaLabel={strings.editor.removeStepAriaLabel(
            props.stepIndex + 1,
            displayTitle,
          )}
          iconPath={TRASH_ICON_PATH}
          onClick={removal.request}
        />
      </Actions>
      <EditorRemoveDialog
        confirmation={removal}
        title={strings.editor.confirmRemoveStep(displayTitle)}
        confirmLabel={strings.editor.removeStep}
      />
    </details>
  );
}
