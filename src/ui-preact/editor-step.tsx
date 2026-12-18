import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { hasContent } from "../guards.ts";
import { localisedGet } from "../locales.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { useStrings } from "./locale-context.ts";
import type { EditorStepProps } from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import {
  EditorGrid,
  EditorLocalisedInput,
  EditorMeta,
  EditorTextInput,
} from "./editor-fields.tsx";
import { EditorQuestion } from "./editor-question.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { Actions } from "./primitives/actions.tsx";

export function EditorStep(props: EditorStepProps) {
  const strings = useStrings();
  const { canonical } = useEditorLocales();
  const step = props.step;
  const title = localisedGet(step.title, canonical, canonical);
  const displayTitle = hasContent(title) ? title : strings.editor.noTitle;
  return (
    <details class="editor-step" open>
      <summary>
        <strong>
          <CvText
            text={strings.editor.stepHeading(
              props.stepIndex + 1,
              displayTitle,
            )}
          />
        </strong>
        <EditorMeta>
          {strings.editor.questionCountText(step.questions.length)}
        </EditorMeta>
      </summary>
      <EditorGrid>
        <EditorTextInput
          label={strings.editor.stepIdLabel}
          value={step.id}
          onInput={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              current.id = value.trim();
            })}
        />
        <EditorLocalisedInput
          label={strings.editor.stepTitleLabel}
          text={step.title}
          onChange={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              if (value !== undefined) current.title = value;
            })}
        />
        <EditorLocalisedInput
          label={strings.editor.stepIntroLabel}
          text={step.intro}
          optional
          onChange={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              if (value !== undefined) current.intro = value;
              else delete current.intro;
            })}
        />
      </EditorGrid>
      <div class="editor-questions">
        {step.questions.map((question, index) => (
          <EditorQuestion
            key={`${question.qid}-${index}`}
            question={question}
            location={{ stepIndex: props.stepIndex, questionPath: [index] }}
            controller={props.controller}
          />
        ))}
        <TextButton
          label={strings.editor.addQuestion}
          iconPath={ADD_ICON_PATH}
          onClick={() => props.controller.addQuestion(props.stepIndex)}
        />
      </div>
      <Actions>
        <TextButton
          label={strings.editor.removeStep}
          iconPath={TRASH_ICON_PATH}
          onClick={() => {
            if (!confirm(strings.editor.confirmRemoveStep(displayTitle))) {
              return;
            }
            props.controller.removeStep(props.stepIndex);
          }}
        />
      </Actions>
    </details>
  );
}
