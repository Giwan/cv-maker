import { assert, assertEquals } from "./assert.ts";
import { fixtureQuestions } from "./char-pdf-fixtures.ts";
import {
  createDraft,
  removeAnswer,
  setAnswer,
  setLastStepId,
  setPhotoHidden,
  setTemplateId,
  touchUpdatedAt,
} from "../src/application/draft-operations.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import type { Clock } from "../src/types/clock.ts";

const FIRST_MOMENT = new Date("2026-02-03T04:05:06.000Z");
const LATER_MOMENT = new Date("2026-02-03T05:06:07.000Z");

const firstClock: Clock = {
  now: () => new Date(FIRST_MOMENT.getTime()),
};

const laterClock: Clock = {
  now: () => new Date(LATER_MOMENT.getTime()),
};

Deno.test("createDraft creates an empty concept for the question set at the injected moment", () => {
  const questions = fixtureQuestions();
  const draft = createDraft(questions, "test-version", firstClock);

  assertEquals(draft.schemaVersion, SCHEMA_VERSION);
  assertEquals(draft.questions, {
    id: questions.id,
    version: questions.version,
  });
  assertEquals(draft.answers, {});
  assertEquals(draft.ui.lastStepId, questions.steps[0].id);
  assertEquals(draft.meta.createdAt, FIRST_MOMENT.toISOString());
  assertEquals(draft.meta.updatedAt, FIRST_MOMENT.toISOString());
  assertEquals(draft.meta.appVersion, "test-version");
});

Deno.test("setAnswer returns a new draft and leaves the original answers untouched", () => {
  const original = createDraft(fixtureQuestions(), "test-version", firstClock);
  const next = setAnswer(original, "basics.name", "Ada");

  assert(next !== original);
  assertEquals(original.answers, {});
  assertEquals(next.answers, { "basics.name": "Ada" });
});

Deno.test("setAnswer copies nested answer values instead of sharing them", () => {
  const original = createDraft(fixtureQuestions(), "test-version", firstClock);
  const entries = [{ position: "Bakker" }];
  const next = setAnswer(original, "work", entries);
  entries[0].position = "Slager";

  assertEquals(next.answers.work, [{ position: "Bakker" }]);
});

Deno.test("setAnswer removes empty values with the legacy isEmpty semantics", () => {
  const original = setAnswer(
    createDraft(fixtureQuestions(), "test-version", firstClock),
    "basics.name",
    "Ada",
  );

  assertEquals(setAnswer(original, "basics.name", "").answers, {});
  assertEquals(setAnswer(original, "basics.name", "   ").answers, {});
  assertEquals(setAnswer(original, "basics.name", []).answers, {});
  assertEquals(setAnswer(original, "basics.name", {}).answers, {});
  assertEquals(setAnswer(original, "basics.name", 0).answers, {
    "basics.name": 0,
  });
  assertEquals(setAnswer(original, "basics.name", false).answers, {
    "basics.name": false,
  });
});

Deno.test("removeAnswer removes only the requested qid", () => {
  const withName = setAnswer(
    createDraft(fixtureQuestions(), "test-version", firstClock),
    "basics.name",
    "Ada",
  );
  const withPhone = setAnswer(withName, "basics.phone", "06");
  const next = removeAnswer(withPhone, "basics.name");

  assertEquals(next.answers, { "basics.phone": "06" });
  assertEquals(withPhone.answers, {
    "basics.name": "Ada",
    "basics.phone": "06",
  });
});

Deno.test("touchUpdatedAt changes only updatedAt", () => {
  const original = createDraft(fixtureQuestions(), "test-version", firstClock);
  const next = touchUpdatedAt(original, laterClock);

  assertEquals(original.meta.updatedAt, FIRST_MOMENT.toISOString());
  assertEquals(next.meta.createdAt, FIRST_MOMENT.toISOString());
  assertEquals(next.meta.updatedAt, LATER_MOMENT.toISOString());
});

Deno.test("setLastStepId returns a copy with the requested step id", () => {
  const original = createDraft(fixtureQuestions(), "test-version", firstClock);
  const next = setLastStepId(original, "stap-2");

  assertEquals(original.ui.lastStepId, "fixture");
  assertEquals(next.ui.lastStepId, "stap-2");
});

Deno.test("draft operation results are frozen against accidental mutation", () => {
  const draft = setAnswer(
    createDraft(fixtureQuestions(), "test-version", firstClock),
    "basics.name",
    "Ada",
  );

  assert(Object.isFrozen(draft));
  assert(Object.isFrozen(draft.answers));
  assert(Object.isFrozen(draft.ui));
  assert(Object.isFrozen(draft.meta));
});

Deno.test("setPhotoHidden stores visibility without mutating the draft and restores the absent default", () => {
  const draft = createDraft(fixtureQuestions(), "test-version", firstClock);

  const hidden = setPhotoHidden(draft, true);
  const shown = setPhotoHidden(hidden, false);

  assertEquals(draft.ui.photoHidden, undefined);
  assertEquals(hidden.ui.photoHidden, true);
  assertEquals(shown.ui.photoHidden, undefined);
  assert(Object.isFrozen(hidden.ui));
});

Deno.test("setTemplateId returns a new draft with the template without mutating the input", () => {
  const draft = createDraft(fixtureQuestions(), "test-version", firstClock);

  const next = setTemplateId(draft, TEMPLATE_ID.teal);

  assertEquals(next.ui.templateId, TEMPLATE_ID.teal);
  assertEquals(draft.ui.templateId, undefined);
  assertEquals(next.ui.lastStepId, draft.ui.lastStepId);
});
