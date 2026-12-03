import { PROBE_COPY } from "../constants/probe.ts";
import type { SessionProbeProps } from "../types/ui-probe.ts";
import {
  hasSummaryAnswer,
  summaryAnswer,
  summaryQuestion,
} from "./probe-state.ts";
import { SummaryField } from "./summary-field.tsx";
import { useSessionSnapshot } from "./use-session-snapshot.ts";

function presenceText(hasAnswer: boolean): string {
  return hasAnswer ? PROBE_COPY.yes : PROBE_COPY.no;
}

export function SessionProbe({ controller }: SessionProbeProps) {
  const snapshot = useSessionSnapshot(controller);
  const question = summaryQuestion(snapshot.questions);
  const answer = summaryAnswer(snapshot);
  return (
    <main>
      <h1>{PROBE_COPY.title}</h1>
      <p>{PROBE_COPY.intro}</p>
      <SummaryField
        qid={question.qid}
        label={question.label}
        placeholder={question.placeholder}
        value={answer}
        onAnswer={controller.setAnswer}
      />
      <dl>
        <dt>{PROBE_COPY.revision}</dt>
        <dd>{snapshot.revision}</dd>
        <dt>{PROBE_COPY.answerPresent}</dt>
        <dd>{presenceText(hasSummaryAnswer(snapshot))}</dd>
      </dl>
    </main>
  );
}
