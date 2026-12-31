import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  blurIn,
  createPreactDocument,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import type { PhotoServices } from "../src/types/ui/fields.ts";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { TextField } from "../src/ui-preact/fields/text-field.tsx";
import { TextareaField } from "../src/ui-preact/fields/textarea-field.tsx";
import { SelectField } from "../src/ui-preact/fields/select-field.tsx";
import { DateField } from "../src/ui-preact/fields/date-field.tsx";
import { YearField } from "../src/ui-preact/fields/year-field.tsx";
import { RadioField } from "../src/ui-preact/fields/radio-field.tsx";
import { RatingField } from "../src/ui-preact/fields/rating-field.tsx";
import { PicklistField } from "../src/ui-preact/fields/picklist-field.tsx";
import { PeriodField } from "../src/ui-preact/fields/period-field.tsx";
import { PhotoField } from "../src/ui-preact/fields/photo-field.tsx";
import { GroupField } from "../src/ui-preact/fields/group-field.tsx";

function makeQuestion(type: string): ResolvedQuestion {
  return resolvedQuestion({
    qid: "test.vraag",
    type: type as Question["type"],
    label: "Testvraag",
    help: "Hulp bij dit veld.",
    options: ["Een", "Twee"],
    questions: [],
  } as Question);
}

const photoServices: PhotoServices = {
  port: {
    save: () => Promise.resolve({ file: "unused.png", mime: "image/png" }),
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(null),
  },
  urls: { create: () => "blob:unused", revoke: () => {} },
};

function renderField(type: string, component: unknown): Element {
  const question = makeQuestion(type);
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(FieldCard as never, { question, filled: false }, [
      h(component as never, {
        question,
        value: null,
        photo: photoServices,
        onAnswer: () => {},
      }) as never,
    ]) as never,
  );
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function assertHelpDescription(root: Element, selector: string): void {
  const help = must(root.querySelector(".card-help"), "hulptekst");
  const control = must(root.querySelector(selector), "gebonden controle");
  assertEquals(help.getAttribute("id"), "veld-test-vraag-help");
  assertEquals(
    control.getAttribute("aria-describedby"),
    help.getAttribute("id"),
  );
}

Deno.test("preact field help: simple controls reference their rendered help", () => {
  const cases = [
    [TextField, QUESTION_TYPE.text, "input"],
    [TextareaField, QUESTION_TYPE.textarea, "textarea"],
    [SelectField, QUESTION_TYPE.select, "select"],
    [DateField, QUESTION_TYPE.date, "input"],
    [YearField, QUESTION_TYPE.year, "input"],
  ] as const;

  for (const [component, type, selector] of cases) {
    assertHelpDescription(renderField(type, component), selector);
  }
});

Deno.test("preact field help: composite controls and outer groups reference their rendered help", () => {
  const cases = [
    [RadioField, QUESTION_TYPE.radio, '[role="radiogroup"]'],
    [RatingField, QUESTION_TYPE.rating, '[role="radiogroup"]'],
    [PicklistField, QUESTION_TYPE.picklist, '[role="group"]'],
    [PeriodField, QUESTION_TYPE.period, '[role="group"]'],
    [PhotoField, QUESTION_TYPE.photo, '[role="group"]'],
    [GroupField, QUESTION_TYPE.group, ".card"],
  ] as const;

  for (const [component, type, selector] of cases) {
    assertHelpDescription(renderField(type, component), selector);
  }
});

Deno.test("preact field help: year errors augment rather than replace help", async () => {
  const root = renderField(QUESTION_TYPE.year, YearField);
  const input = must(root.querySelector("input"), "jaarveld");
  await typeIn(input, "202");
  await blurIn(input);

  assertEquals(
    input.getAttribute("aria-describedby"),
    "veld-test-vraag-help veld-test-vraag-fout",
  );
});
