import { assert, assertEquals } from "./assert.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { QID } from "../src/constants/qids.ts";
import { isText } from "../src/question-type.ts";
import { defaultQuestions } from "../src/questions.ts";
import {
  contactStepIndex,
  hasNameAnswer,
  nameAnswer,
  nameQuestion,
} from "../src/ui-preact/wizard-state.ts";

Deno.test("the wizard locators find the real contact name question", () => {
  const questions = defaultQuestions();
  const question = nameQuestion(questions);

  assertEquals(contactStepIndex(questions), 0);
  assertEquals(question.qid, QID.name);
  assert(isText(question.type));
});

Deno.test("the session controller drives the wizard name state", () => {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "probe-test",
  });

  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  controller.setAnswer(QID.name, "Giwan Persaud");
  const filled = controller.snapshot();

  assertEquals(filled.stepIndex, 0);
  assertEquals(filled.revision, 2);
  assertEquals(nameAnswer(filled), "Giwan Persaud");
  assert(hasNameAnswer(filled));

  controller.removeAnswer(QID.name);
  const cleared = controller.snapshot();

  assertEquals(cleared.revision, 3);
  assertEquals(nameAnswer(cleared), "");
  assertEquals(hasNameAnswer(cleared), false);
});
