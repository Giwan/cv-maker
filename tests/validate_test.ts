import { assert, assertEquals } from "./assert.ts";
import { defaultQuestions } from "../src/questions.ts";
import { VALIDATION_ERROR } from "../src/constants/validation.ts";
import { validateConcept, validateQuestionSet } from "../src/validate.ts";

function validConcept() {
  return {
    schemaVersion: 1,
    questions: { id: "nl-standaard", version: 1 },
    answers: {},
    ui: { lastStepId: "contact" },
    meta: {
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      appVersion: "0.2.0",
    },
  };
}

Deno.test("de standaardset is geldig", () => {
  const errors = validateQuestionSet(defaultQuestions());
  assertEquals(errors, []);
});

Deno.test("een dubbele qid is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[0].questions.push({
    qid: "basics.name",
    type: "text",
    label: "Nog een naam",
    map: "basics.name",
  });
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.code === VALIDATION_ERROR.qidNotUnique),
    "verwacht een uniciteitsfout",
  );
});

Deno.test("dezelfde qid in verschillende groepscopes is toegestaan", () => {
  const questions = defaultQuestions();
  const group = questions.steps[2].questions[0];
  if (!group.questions) throw new Error("groepsvragen ontbreken");
  group.questions.push({
    qid: "basics.name",
    type: "text",
    label: "Nog een naam in een groep",
    map: "basics.name",
  });

  const errors = validateQuestionSet(questions);

  assert(
    !errors.some((error) => error.code === VALIDATION_ERROR.qidNotUnique),
    "verschillende groepscopes delen geen antwoordnamespace",
  );
});

Deno.test("dezelfde qid in geneste groepscopes is toegestaan", () => {
  const questions = defaultQuestions();
  const group = questions.steps[2].questions[0];
  if (!group.questions) throw new Error("groepsvragen ontbreken");
  group.questions.push({
    qid: "geneste.groep",
    type: "group",
    label: "Geneste groep",
    questions: [{
      qid: "basics.name",
      type: "text",
      label: "Nog een geneste naam",
      map: "basics.name",
    }],
  });

  const errors = validateQuestionSet(questions);

  assert(
    !errors.some((error) => error.code === VALIDATION_ERROR.qidNotUnique),
    "geneste groepscopes delen geen antwoordnamespace",
  );
});

Deno.test("een dubbele qid binnen dezelfde groepscope is een fout", () => {
  const questions = defaultQuestions();
  const group = questions.steps[2].questions[0];
  if (!group.questions) throw new Error("groepsvragen ontbreken");
  group.questions.push({
    qid: "name",
    type: "text",
    label: "Nog een werkgevernaam",
    map: "name",
  });

  const errors = validateQuestionSet(questions);

  assert(
    errors.some((error) => error.code === VALIDATION_ERROR.qidNotUnique),
    "verwacht een uniciteitsfout binnen dezelfde groep",
  );
});

Deno.test("een onbekend type is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[0].questions[0].type = "onbekend" as never;
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.code === VALIDATION_ERROR.unknownQuestionType),
    "verwacht een typefout",
  );
});

Deno.test("een groep zonder vragen is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[2].questions[0].questions = [];
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.groupQuestionRequired
    ),
    "verwacht een groeps fout",
  );
});

Deno.test("een ontbrekende map is een fout", () => {
  const questions = defaultQuestions();
  delete questions.steps[0].questions[0].map;
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.path.endsWith(".map")),
    "verwacht een map-fout",
  );
});

Deno.test("een geldig concept levert geen fouten", () => {
  assertEquals(validateConcept(validConcept()), []);
});

Deno.test("een concept met ongeldige geneste velden is een fout", () => {
  const candidate = {
    ...validConcept(),
    questions: { id: "", version: 1 },
    ui: { lastStepId: "" },
    meta: { ...validConcept().meta, appVersion: "" },
  };

  const paths = validateConcept(candidate).map((error) => error.path);

  assert(paths.includes("questions.id"), "verwacht een questions.id-fout");
  assert(paths.includes("ui.lastStepId"), "verwacht een ui.lastStepId-fout");
  assert(
    paths.includes("meta.appVersion"),
    "verwacht een meta.appVersion-fout",
  );
});

Deno.test("een concept zonder answers is een fout", () => {
  const errors = validateConcept({ schemaVersion: 1 });
  assert(errors.length > 0, "verwacht fouten");
});

Deno.test("required localised text must have content in the canonical locale", () => {
  const questions = defaultQuestions();
  questions.steps[0].title = { "nl-NL": " ", "en-GB": "Basics" };

  const errors = validateQuestionSet(questions);

  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.translationMissing &&
      error.path === "steps[0].title"
    ),
    "expected a canonical translation error",
  );
});

Deno.test("the set locale selects which translation is canonical", () => {
  const questions = defaultQuestions();
  questions.locale = "en-GB";
  questions.title = { "nl-NL": "", "en-GB": "English questions" };

  assertEquals(validateQuestionSet(questions), []);
});

Deno.test("optional question texts are validated in the canonical locale", () => {
  const questions = defaultQuestions();
  const question = questions.steps[0].questions[0];
  question.help = { "nl-NL": " ", "en-GB": "Help" };
  question.placeholder = { "nl-NL": " ", "en-GB": "Placeholder" };
  question.addLabel = { "nl-NL": " ", "en-GB": "Add" };
  question.example = { "nl-NL": " ", "en-GB": "Example" };

  const errors = validateQuestionSet(questions);
  const paths = errors
    .filter((error) => error.code === VALIDATION_ERROR.translationMissing)
    .map((error) => error.path);

  assertEquals(paths, [
    "steps[0].questions[0].help",
    "steps[0].questions[0].placeholder",
    "steps[0].questions[0].addLabel",
    "steps[0].questions[0].example",
  ]);
});

Deno.test("een concept met een sjabloon-id is geldig", () => {
  const candidate = {
    ...validConcept(),
    ui: { ...validConcept().ui, templateId: "teal" },
  };
  assertEquals(validateConcept(candidate), []);
});

Deno.test("een onbekend sjabloon-id blijft geldig en valt later terug", () => {
  const candidate = {
    ...validConcept(),
    ui: { ...validConcept().ui, templateId: "toekomstig" },
  };
  assertEquals(validateConcept(candidate), []);
});

Deno.test("photo visibility is an optional boolean on the concept", () => {
  const hidden = {
    ...validConcept(),
    ui: { ...validConcept().ui, photoHidden: true },
  };
  const shown = {
    ...validConcept(),
    ui: { ...validConcept().ui, photoHidden: false },
  };
  const invalid = {
    ...validConcept(),
    ui: { ...validConcept().ui, photoHidden: "yes" },
  };

  assertEquals(validateConcept(validConcept()), []);
  assertEquals(validateConcept(hidden), []);
  assertEquals(validateConcept(shown), []);
  assertEquals(
    validateConcept(invalid).map((error) => error.path),
    ["ui.photoHidden"],
  );
});

Deno.test("een sjabloon-id dat geen tekst is, is een fout", () => {
  const candidate = {
    ...validConcept(),
    ui: { ...validConcept().ui, templateId: 3 },
  };
  const paths = validateConcept(candidate).map((error) => error.path);
  assert(paths.includes("ui.templateId"), "verwacht een ui.templateId-fout");
});

function minimalSet() {
  return {
    schemaVersion: 1,
    id: "test-set",
    version: 1,
    title: "Test set",
    steps: [
      {
        id: "step",
        title: "Step",
        questions: [
          { qid: "q1", type: "text", label: "Label", map: "q1" },
        ],
      },
    ],
  };
}

Deno.test("validateQuestionSet: a minimal valid set has no errors", () => {
  assertEquals(validateQuestionSet(minimalSet()), []);
});

Deno.test("validateQuestionSet: a non-record value is a set error", () => {
  assertEquals(
    validateQuestionSet(null).map((error) => error.code),
    [VALIDATION_ERROR.questionSetObject],
  );
});

Deno.test("validateQuestionSet: a schema mismatch reports the expected version", () => {
  assertEquals(validateQuestionSet({ ...minimalSet(), schemaVersion: 2 }), [{
    path: "schemaVersion",
    code: VALIDATION_ERROR.schemaVersion,
    params: { expected: 1 },
  }]);
});

Deno.test("validateQuestionSet: the set id and version are required", () => {
  const errors = validateQuestionSet({ ...minimalSet(), id: "", version: 1.5 });
  const paths = errors.map((error) => error.path);
  assert(paths.includes("id"), "expected an id error");
  assert(paths.includes("version"), "expected a version error");
});

Deno.test("validateQuestionSet: steps must be a non-empty list", () => {
  const missing = validateQuestionSet({ ...minimalSet(), steps: undefined });
  assert(
    missing.some((error) => error.code === VALIDATION_ERROR.stepsNonEmptyList),
    "expected a steps error when steps are absent",
  );
  const empty = validateQuestionSet({ ...minimalSet(), steps: [] });
  assert(
    empty.some((error) => error.code === VALIDATION_ERROR.stepsNonEmptyList),
    "expected a steps error when steps are empty",
  );
});

Deno.test("validateQuestionSet: a non-record step is a step error", () => {
  const errors = validateQuestionSet({ ...minimalSet(), steps: [null] });
  assertEquals(
    errors.map((error) => error.code),
    [VALIDATION_ERROR.stepObject],
  );
});

Deno.test("validateQuestionSet: a step needs an id, a title and a questions list", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{ id: "", title: " ", questions: "no-list" }],
  });
  assertEquals(errors.map((error) => error.path), [
    "steps[0].id",
    "steps[0].title",
    "steps[0].questions",
  ]);
});

Deno.test("validateQuestionSet: a non-record question is a question error", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{ id: "step", title: "Step", questions: [42] }],
  });
  assertEquals(
    errors.map((error) => error.code),
    [VALIDATION_ERROR.questionObject],
  );
});

Deno.test("validateQuestionSet: a question needs a qid", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{
      id: "step",
      title: "Step",
      questions: [{ type: "text", label: "Label", map: "q1" }],
    }],
  });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.qidRequired &&
      error.path === "steps[0].questions[0].qid"
    ),
    "expected a qid error",
  );
});

Deno.test("validateQuestionSet: an option question needs options", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{
      id: "step",
      title: "Step",
      questions: [{ qid: "q2", type: "radio", label: "Pick", map: "q2" }],
    }],
  });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.optionsRequired &&
      error.path === "steps[0].questions[0].options"
    ),
    "expected an options error",
  );
});

Deno.test("validateQuestionSet: option labels are validated", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{
      id: "step",
      title: "Step",
      questions: [{
        qid: "q2",
        type: "radio",
        label: "Pick",
        map: "q2",
        options: [""],
      }],
    }],
  });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.translationMissing &&
      error.path === "steps[0].questions[0].options[0]"
    ),
    "expected an option label error",
  );
});

Deno.test("validateQuestionSet: localised records must contain only strings", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    title: { "nl-NL": 42 },
  });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.translationMissing &&
      error.path === "title"
    ),
    "expected a translation error for a non-string value",
  );
});

Deno.test("validateQuestionSet: group children are validated recursively", () => {
  const errors = validateQuestionSet({
    ...minimalSet(),
    steps: [{
      id: "step",
      title: "Step",
      questions: [{
        qid: "g",
        type: "group",
        label: "Group",
        questions: [null],
      }],
    }],
  });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.questionObject &&
      error.path === "steps[0].questions[0].questions[0]"
    ),
    "expected a nested question error",
  );
});

Deno.test("validateConcept: a non-record value is a concept error", () => {
  assertEquals(
    validateConcept(null).map((error) => error.code),
    [VALIDATION_ERROR.conceptObject],
  );
});

Deno.test("validateConcept: nested objects must be records", () => {
  const candidate = {
    ...validConcept(),
    questions: null,
    ui: null,
    meta: null,
  };
  assertEquals(
    validateConcept(candidate).map((error) => error.path),
    ["questions", "ui", "meta"],
  );
});

Deno.test("validateConcept: the questions version must be an integer", () => {
  const candidate = {
    ...validConcept(),
    questions: { id: "set", version: 1.5 },
  };
  assert(
    validateConcept(candidate).some((error) =>
      error.code === VALIDATION_ERROR.questionsVersionRequired &&
      error.path === "questions.version"
    ),
    "expected a questions version error",
  );
});

Deno.test("validateConcept: every meta field must be a non-empty string", () => {
  const candidate = {
    ...validConcept(),
    meta: { createdAt: "", updatedAt: "x", appVersion: "y" },
  };
  assertEquals(
    validateConcept(candidate).map((error) => error.path),
    ["meta.createdAt"],
  );
});

Deno.test("validateConcept: reports a schema version mismatch", () => {
  const errors = validateConcept({ ...validConcept(), schemaVersion: 9 });
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.schemaVersion &&
      error.path === "schemaVersion"
    ),
    "expected a schema version error",
  );
});
