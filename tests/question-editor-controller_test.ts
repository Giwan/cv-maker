import { assertEquals } from "./assert.ts";
import { createQuestionEditorController } from "../src/application/question-editor-controller.ts";
import { questionEditorControllerOptions } from "../src/ui-preact/editor-controller-options.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import type { QuestionSet } from "../src/types/questions.ts";

function englishQuestions(): QuestionSet {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "test-questions",
    version: 1,
    title: "Test questions",
    locale: "en-GB",
    locales: ["en-GB"],
    updatedAt: "2026-01-01T00:00:00.000Z",
    steps: [{
      id: "details",
      title: "Details",
      questions: [{
        qid: "details.name",
        type: QUESTION_TYPE.text,
        label: "Name",
        map: "details.name",
      }],
    }],
  };
}

Deno.test("question editor: a new step title follows the canonical question locale", () => {
  const controller = createQuestionEditorController(
    englishQuestions(),
    questionEditorControllerOptions(),
  );

  controller.addStep();

  assertEquals(controller.snapshot().steps.at(-1)?.title, "New step");
});

Deno.test("question editor: generated step ids do not collide after removal", () => {
  const initial = englishQuestions();
  initial.steps.push({ ...initial.steps[0], id: "step-2" });
  initial.steps[0].id = "step-1";
  const controller = createQuestionEditorController(
    initial,
    questionEditorControllerOptions(),
  );

  controller.removeStep(0);
  controller.addStep();

  const ids = controller.snapshot().steps.map((step) => step.id);
  assertEquals(new Set(ids).size, ids.length);
  assertEquals(ids.at(-1), "step-3");
});

Deno.test("question editor: stable keys survive id edits and follow surviving nested questions", () => {
  const initial = englishQuestions();
  const parent = initial.steps[0].questions[0];
  parent.type = QUESTION_TYPE.group;
  parent.questions = [
    { qid: "child.one", type: QUESTION_TYPE.text, label: "One" },
    { qid: "child.two", type: QUESTION_TYPE.text, label: "Two" },
  ];
  const controller = createQuestionEditorController(
    initial,
    questionEditorControllerOptions(),
  );
  const parentLocation = { stepIndex: 0, questionPath: [0] };
  const stepKey = controller.stepKey(0);
  const parentKey = controller.questionKey(parentLocation);
  const survivingKey = controller.questionKey({
    stepIndex: 0,
    questionPath: [0, 1],
  });

  controller.updateStep(0, (step) => {
    step.id = "changed-step";
  });
  controller.updateQuestion(parentLocation, (question) => {
    question.qid = "changed-parent";
  });
  assertEquals(controller.stepKey(0), stepKey);
  assertEquals(controller.questionKey(parentLocation), parentKey);

  controller.removeQuestion({ stepIndex: 0, questionPath: [0, 0] });
  assertEquals(
    controller.questionKey({ stepIndex: 0, questionPath: [0, 0] }),
    survivingKey,
  );

  controller.addQuestion(0, [0]);
  const addedKey = controller.questionKey({
    stepIndex: 0,
    questionPath: [0, 1],
  });
  controller.removeQuestion({ stepIndex: 0, questionPath: [0, 0] });
  assertEquals(
    controller.questionKey({ stepIndex: 0, questionPath: [0, 0] }),
    addedKey,
  );
});

Deno.test("question editor: generated question ids do not collide after removal", () => {
  const initial = englishQuestions();
  initial.steps[0].id = "step-1";
  initial.steps[0].questions[0].qid = "question-1";
  initial.steps[0].questions.push({
    ...initial.steps[0].questions[0],
    qid: "question-2",
  });
  const controller = createQuestionEditorController(
    initial,
    questionEditorControllerOptions(),
  );
  const location = { stepIndex: 0, questionPath: [0] };

  controller.removeQuestion(location);
  controller.addQuestion(0);

  const qids = controller.snapshot().steps[0].questions.map((question) =>
    question.qid
  );
  assertEquals(new Set(qids).size, qids.length);
  assertEquals(qids.at(-1), "question-3");
});
