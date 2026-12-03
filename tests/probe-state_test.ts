import { assert, assertEquals } from "./assert.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { QID } from "../src/constants/qids.ts";
import { isTextarea } from "../src/question-type.ts";
import { defaultQuestions } from "../src/questions.ts";
import {
  hasSummaryAnswer,
  profileStepIndex,
  summaryAnswer,
  summaryQuestion,
} from "../src/ui-preact/probe-state.ts";

Deno.test("the probe finds the real profile summary question", () => {
  const questions = defaultQuestions();
  const question = summaryQuestion(questions);

  assertEquals(profileStepIndex(questions), 1);
  assertEquals(question.qid, QID.summary);
  assert(isTextarea(question.type));
});

Deno.test("the session controller drives the probe summary state", () => {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "probe-test",
  });

  controller.startNewConcept();
  controller.goToStep(profileStepIndex(questions));
  controller.setAnswer(QID.summary, "Ik scherp graag teksten aan.");
  const filled = controller.snapshot();

  assertEquals(filled.stepIndex, 1);
  assertEquals(filled.revision, 3);
  assertEquals(summaryAnswer(filled), "Ik scherp graag teksten aan.");
  assert(hasSummaryAnswer(filled));

  controller.removeAnswer(QID.summary);
  const cleared = controller.snapshot();

  assertEquals(cleared.revision, 4);
  assertEquals(summaryAnswer(cleared), "");
  assertEquals(hasSummaryAnswer(cleared), false);
});
