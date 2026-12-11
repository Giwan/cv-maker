import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../constants/icons.ts";
import { EDITOR_COPY } from "../constants/editor.ts";

import type { EditorStepProps } from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import { EditorGrid, EditorMeta, EditorTextInput } from "./editor-fields.tsx";
import { EditorQuestion } from "./editor-question.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { Actions } from "./primitives/actions.tsx";

function removeStep(props: EditorStepProps): void {
  if (!confirm(`Stap "${props.step.title}" verwijderen?`)) return;
  props.controller.removeStep(props.stepIndex);
}

export function EditorStep(props: EditorStepProps) {
  const step = props.step;
  return (
    <details class="editor-step" open>
      <summary>
        <strong>
          Stap {props.stepIndex + 1}:{" "}
          <CvText text={step.title || "(geen titel)"} />
        </strong>
        <EditorMeta>{step.questions.length} vragen</EditorMeta>
      </summary>
      <EditorGrid>
        <EditorTextInput
          label="id (stabiel)"
          value={step.id}
          onInput={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              current.id = value.trim();
            })}
        />
        <EditorTextInput
          label="Titel"
          value={step.title}
          onInput={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              current.title = value;
            })}
        />
        <EditorTextInput
          label="Intro (optioneel)"
          value={step.intro ?? ""}
          onInput={(value) =>
            props.controller.updateStep(props.stepIndex, (current) => {
              if (value) current.intro = value;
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
          label={EDITOR_COPY.addQuestion}
          iconPath={ADD_ICON_PATH}
          onClick={() => props.controller.addQuestion(props.stepIndex)}
        />
      </div>
      <Actions>
        <TextButton
          label={EDITOR_COPY.removeStep}
          iconPath={TRASH_ICON_PATH}
          onClick={() => removeStep(props)}
        />
      </Actions>
    </details>
  );
}
