import { assert, assertEquals } from "./assert.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import { fixtureQuestions } from "./char-pdf-fixtures.ts";
import { codedErrorDetail } from "../src/coded-error.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import {
  createDraft,
  setLastStepId,
} from "../src/application/draft-operations.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import type { SessionSnapshot } from "../src/types/application.ts";
import type { Clock } from "../src/types/clock.ts";
import type { QuestionSet } from "../src/types/questions.ts";
import type { ConceptFile } from "../src/types/session.ts";

const FIRST_MOMENT = new Date("2026-02-03T04:05:06.000Z");
const LATER_MOMENT = new Date("2026-02-03T05:06:07.000Z");

function questionsFixture(): QuestionSet {
  const base = fixtureQuestions();
  return {
    ...base,
    steps: [
      { ...base.steps[0], id: "stap-1" },
      { ...base.steps[0], id: "stap-2" },
      { ...base.steps[0], id: "stap-3", questions: [] },
    ],
  };
}

function localisedQuestionsFixture(): QuestionSet {
  const base = questionsFixture();
  return {
    ...base,
    locales: [DUTCH_LOCALE, BRITISH_ENGLISH_LOCALE],
    steps: base.steps.map((step, index) => ({
      ...step,
      title: {
        [DUTCH_LOCALE]: `Stap ${index + 1}`,
        [BRITISH_ENGLISH_LOCALE]: `Step ${index + 1}`,
      },
    })),
  };
}

function clockAt(moment: Date): Clock {
  return { now: () => new Date(moment.getTime()) };
}

function controller(
  initialConcept: ConceptFile | null = null,
  clock = clockAt(FIRST_MOMENT),
) {
  return createSessionController({
    questions: questionsFixture(),
    appVersion: "test-version",
    locale: DUTCH_LOCALE,
    clock,
    initialConcept,
  });
}

Deno.test("session controller uses English as the fallback UI locale", () => {
  const subject = createSessionController({
    questions: localisedQuestionsFixture(),
    appVersion: "test-version",
    clock: clockAt(FIRST_MOMENT),
  });

  const snapshot = subject.snapshot();

  assertEquals(snapshot.locale, BRITISH_ENGLISH_LOCALE);
  assertEquals(snapshot.questionLocale, BRITISH_ENGLISH_LOCALE);
  assertEquals(snapshot.questions.steps[0].title, "Step 1");
});

Deno.test("session controller starts with revision zero and no concept", () => {
  const subject = controller();
  const snapshot = subject.snapshot();

  assertEquals(snapshot.revision, 0);
  assertEquals(snapshot.concept, null);
  assertEquals(snapshot.stepIndex, 0);
  assertEquals(snapshot.questions.id, "fixture-set");
});

Deno.test("startNewConcept creates a draft and emits revision one", () => {
  const subject = controller();
  const emitted: SessionSnapshot[] = [];
  subject.subscribe((snapshot) => emitted.push(snapshot));

  subject.startNewConcept();

  assertEquals(emitted.length, 1);
  assertEquals(emitted[0].revision, 1);
  assertEquals(subject.snapshot().concept?.questions, {
    id: "fixture-set",
    version: 7,
  });
  assertEquals(subject.snapshot().concept?.ui.lastStepId, "stap-1");
});

Deno.test("setAnswer without an active concept throws a coded missing-concept error", () => {
  const subject = controller();
  let code: string | null = null;

  try {
    subject.setAnswer("basics.name", "Ada");
  } catch (cause) {
    code = codedErrorDetail(cause)?.code ?? null;
  }

  assertEquals(code, UI_ERROR.missingConcept);
});

Deno.test("setAnswer and removeAnswer apply immutable draft operations and increment revisions", () => {
  const subject = controller();
  subject.startNewConcept();
  const before = subject.snapshot();

  subject.setAnswer("basics.name", "Ada");
  const withAnswer = subject.snapshot();
  subject.removeAnswer("basics.name");
  const withoutAnswer = subject.snapshot();

  assertEquals(before.revision, 1);
  assertEquals(withAnswer.revision, 2);
  assertEquals(withoutAnswer.revision, 3);
  assertEquals(before.concept?.answers, {});
  assertEquals(withAnswer.concept?.answers, { "basics.name": "Ada" });
  assertEquals(withoutAnswer.concept?.answers, {});
});

Deno.test("setAnswer stamps updatedAt and the current step id through the controller", () => {
  const subject = controller(null, clockAt(LATER_MOMENT));
  subject.startNewConcept();
  subject.setAnswer("basics.name", "Ada");
  const concept = subject.snapshot().concept;

  assertEquals(concept?.meta.updatedAt, LATER_MOMENT.toISOString());
  assertEquals(concept?.ui.lastStepId, "stap-1");
});

Deno.test("goToStep moves to the target step and stores that step id", () => {
  const subject = controller();
  subject.startNewConcept();
  subject.goToStep(1);
  const snapshot = subject.snapshot();

  assertEquals(snapshot.stepIndex, 1);
  assertEquals(snapshot.concept?.ui.lastStepId, "stap-2");
  assertEquals(snapshot.revision, 2);
});

Deno.test("goToStep clamps indexes below zero and beyond the last step", () => {
  const subject = controller();
  subject.startNewConcept();

  subject.goToStep(-5);
  assertEquals(subject.snapshot().stepIndex, 0);
  subject.goToStep(99);
  assertEquals(subject.snapshot().stepIndex, 2);
  assertEquals(subject.snapshot().concept?.ui.lastStepId, "stap-3");
});

Deno.test("an initial concept resumes at its stored step and unknown steps fall back to zero", () => {
  const base = createDraft(
    questionsFixture(),
    "test-version",
    clockAt(FIRST_MOMENT),
  );
  const known = controller(setLastStepId(base, "stap-2"));
  const unknown = controller(setLastStepId(base, "verdwenen"));

  assertEquals(known.snapshot().stepIndex, 1);
  assertEquals(unknown.snapshot().stepIndex, 0);
});

Deno.test("snapshots are frozen and older snapshots do not change after later operations", () => {
  const subject = controller();
  subject.startNewConcept();
  const first = subject.snapshot();
  subject.setAnswer("basics.name", "Ada");

  assert(Object.isFrozen(first));
  assert(Object.isFrozen(first.questions));
  const concept = first.concept;
  if (!concept) throw new Error("concept ontbreekt");
  assert(Object.isFrozen(concept));
  assert(Object.isFrozen(concept.answers));
  assertEquals(concept.answers, {});
  assertEquals(subject.snapshot().concept?.answers, { "basics.name": "Ada" });
});

Deno.test("resolved questions are reused per locale across draft mutations", () => {
  const subject = controller();
  subject.startNewConcept();
  const before = subject.snapshot().questions;

  subject.setAnswer("basics.name", "Ada");

  assert(subject.snapshot().questions === before);
});

Deno.test("setLocale republishes a snapshot resolved in the new locale", () => {
  const subject = createSessionController({
    questions: localisedQuestionsFixture(),
    appVersion: "test-version",
    locale: DUTCH_LOCALE,
    clock: clockAt(FIRST_MOMENT),
  });
  const emitted: SessionSnapshot[] = [];
  subject.subscribe((snapshot) => emitted.push(snapshot));
  const before = subject.snapshot();

  subject.setLocale(BRITISH_ENGLISH_LOCALE);
  const after = subject.snapshot();

  assertEquals(emitted.length, 1);
  assertEquals(after.revision, 1);
  assertEquals(after.locale, BRITISH_ENGLISH_LOCALE);
  assertEquals(after.questionLocale, BRITISH_ENGLISH_LOCALE);
  assertEquals(after.questions.steps[0].title, "Step 1");
  assert(after.questions !== before.questions);

  subject.setLocale(DUTCH_LOCALE);
  assert(subject.snapshot().questions === before.questions);
});

Deno.test("every published operation increments the revision monotonically", () => {
  const subject = controller();
  const revisions: number[] = [];
  subject.subscribe((snapshot) => revisions.push(snapshot.revision));

  subject.startNewConcept();
  subject.setAnswer("basics.name", "Ada");
  subject.goToStep(1);
  subject.removeAnswer("basics.name");

  assertEquals(revisions, [1, 2, 3, 4]);
});

Deno.test("unsubscribed listeners no longer receive snapshots", () => {
  const subject = controller();
  const revisions: number[] = [];
  const unsubscribe = subject.subscribe((snapshot) =>
    revisions.push(snapshot.revision)
  );

  subject.startNewConcept();
  unsubscribe();
  subject.setAnswer("basics.name", "Ada");

  assertEquals(revisions, [1]);
});

Deno.test("setTemplate stores the template on the draft and republishes", () => {
  const subject = controller();
  subject.startNewConcept();
  const before = subject.snapshot().revision;

  subject.setTemplate(TEMPLATE_ID.classicRight);

  assertEquals(
    subject.snapshot().concept?.ui.templateId,
    TEMPLATE_ID.classicRight,
  );
  assertEquals(subject.snapshot().revision, before + 1);
});

Deno.test("setPhotoHidden stores visibility on the draft and republishes", () => {
  const subject = controller();
  subject.startNewConcept();
  const before = subject.snapshot().revision;

  subject.setPhotoHidden(true);

  assertEquals(subject.snapshot().concept?.ui.photoHidden, true);
  assertEquals(subject.snapshot().revision, before + 1);
  subject.setPhotoHidden(false);
  assertEquals(subject.snapshot().concept?.ui.photoHidden, undefined);
});

Deno.test("setTemplate without an active concept throws", () => {
  const subject = controller();
  let threw = false;
  try {
    subject.setTemplate(TEMPLATE_ID.teal);
  } catch {
    threw = true;
  }
  assert(threw, "verwacht een fout zonder concept");
});
