import { missingRequiredQuestions } from "../application/step-validation.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { ResolvedStep } from "../types/questions.ts";
import type { MissingRequiredGroup } from "../types/ui/wizard.ts";

function groupForStep(
  step: ResolvedStep,
  stepIndex: number,
  answers: Record<string, unknown>,
): MissingRequiredGroup | null {
  const missing = missingRequiredQuestions(step, answers);
  if (!hasContent(missing)) return null;
  return { step, stepIndex, missing };
}

export function missingRequiredByStep(
  steps: ResolvedStep[],
  answers: Record<string, unknown>,
): MissingRequiredGroup[] {
  return steps.flatMap((step, stepIndex) => {
    const group = groupForStep(step, stepIndex, answers);
    return isPresent(group) ? [group] : [];
  });
}
