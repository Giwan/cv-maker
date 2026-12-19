import { hasMessage } from "../../guards.ts";
import { isTextarea } from "../../question-type.ts";
import { useStrings } from "../locale-context.ts";
import type { QuestionExampleProps } from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";

function exampleText(question: ResolvedQuestion): string | undefined {
  return isTextarea(question.type) ? question.example : undefined;
}

export function QuestionExample({ question }: QuestionExampleProps) {
  const strings = useStrings();
  const example = exampleText(question);
  if (!hasMessage(example)) return null;
  return (
    <aside class="question-example">
      <p class="question-example__label">{strings.fields.exampleLabel}</p>
      <p class="question-example__text">
        <CvText text={example} />
      </p>
    </aside>
  );
}
