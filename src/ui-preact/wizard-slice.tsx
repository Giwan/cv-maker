import { PROBE_COPY } from "../constants/probe.ts";
import { assert, isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { WizardSliceProps } from "../types/ui/wizard.ts";
import type { Step } from "../types/questions.ts";
import { groupStepIndex, hasNameAnswer } from "./probe-state.ts";
import { useSessionSnapshot } from "./use-session-snapshot.ts";
import { WizardStep } from "./wizard-step.tsx";

function presenceText(hasAnswer: boolean): string {
  return hasAnswer ? PROBE_COPY.yes : PROBE_COPY.no;
}

function currentStep(snapshot: SessionSnapshot): Step {
  const step = snapshot.questions.steps[snapshot.stepIndex];
  assert(isPresent(step), "De huidige wizardstap ontbreekt.");
  return step;
}

function answersOf(snapshot: SessionSnapshot): Record<string, unknown> {
  return snapshot.concept?.answers ?? {};
}

function groupStep(snapshot: SessionSnapshot): Step {
  const step = snapshot.questions.steps[groupStepIndex(snapshot.questions)];
  assert(isPresent(step), "De groepswizardstap ontbreekt.");
  return step;
}

export function WizardSlice({ controller }: WizardSliceProps) {
  const snapshot = useSessionSnapshot(controller);
  return (
    <main>
      <WizardStep
        step={currentStep(snapshot)}
        answers={answersOf(snapshot)}
        onAnswer={controller.setAnswer}
      />
      <WizardStep
        step={groupStep(snapshot)}
        answers={answersOf(snapshot)}
        onAnswer={controller.setAnswer}
      />
      <dl>
        <dt>{PROBE_COPY.revision}</dt>
        <dd>{snapshot.revision}</dd>
        <dt>{PROBE_COPY.answerPresent}</dt>
        <dd>{presenceText(hasNameAnswer(snapshot))}</dd>
      </dl>
    </main>
  );
}
