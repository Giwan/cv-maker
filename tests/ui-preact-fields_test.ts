import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  blurIn,
  createPreactDocument,
  firstField,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { TextField } from "../src/ui-preact/fields/text-field.tsx";
import { TextareaField } from "../src/ui-preact/fields/textarea-field.tsx";
import { YearField } from "../src/ui-preact/fields/year-field.tsx";
import type { AnswerFieldProps } from "../src/types/ui/fields.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";

type FieldComponent = (props: AnswerFieldProps) => Element;

function makeQuestion(
  type: string,
  extra: Record<string, unknown> = {},
): ResolvedQuestion {
  return resolvedQuestion({
    qid: "test.vraag",
    type: type as Question["type"],
    label: "Testvraag",
    ...extra,
  } as Question);
}

function build(
  component: FieldComponent,
  type: string,
  value: unknown,
  extra: Record<string, unknown> = {},
) {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = makeQuestion(type, extra);
  function Harness() {
    const [current, setCurrent] = useState<unknown>(value);
    return h(component as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  return { root, sets, question };
}

function errorElement(root: Element): Element {
  const error = root.querySelector(".field-error");
  if (!error) throw new Error("foutmelding ontbreekt in de testfixture");
  return error;
}

function noErrorYet(root: Element): boolean {
  return root.querySelector(".field-error") === null;
}

Deno.test("preact text field: input with type text inside a label, id and aria-labelledby use the slugged qid", () => {
  const { root } = build(TextField as never, QUESTION_TYPE.text, "Giwan");
  const label = root.firstElementChild;
  assertEquals(label?.tagName.toLowerCase(), "label");
  assertEquals(label?.getAttribute("class"), "field");
  const input = firstField(root);
  assert(input);
  assertEquals(input?.getAttribute("type"), "text");
  assertEquals(input?.getAttribute("id"), "veld-test-vraag");
  assertEquals(input?.getAttribute("aria-labelledby"), "titel-test-vraag");
  assertEquals(inputValue(input as Element), "Giwan");
  assertEquals(input?.getAttribute("autocomplete"), "off");
  assertEquals(input?.getAttribute("tabindex"), null);
});

Deno.test("preact text field: default placeholder is 'Jouw antwoord' and question placeholder wins", () => {
  const plain = build(TextField as never, QUESTION_TYPE.text, "");
  assertEquals(
    firstField(plain.root)?.getAttribute("placeholder"),
    "Jouw antwoord",
  );
  const custom = build(TextField as never, QUESTION_TYPE.text, "", {
    placeholder: "Bijv. Jan",
  });
  assertEquals(
    firstField(custom.root)?.getAttribute("placeholder"),
    "Bijv. Jan",
  );
});

Deno.test("preact text field: non-string initial values become an empty input", () => {
  const { root } = build(TextField as never, QUESTION_TYPE.text, 42);
  assertEquals(inputValue(firstField(root) as Element), "");
});

Deno.test("preact text field: input event reports the raw value", async () => {
  const { root, sets } = build(TextField as never, QUESTION_TYPE.text, "");
  await typeIn(firstField(root), "  witruimte  ");
  assertEquals(sets, ["  witruimte  "]);
});

Deno.test("preact text field: inputMode and maxLength are passed through as attributes", () => {
  const { root } = build(TextField as never, QUESTION_TYPE.text, "", {
    inputMode: "email",
    maxLength: 12,
  });
  const input = firstField(root);
  assertEquals(input?.getAttribute("inputmode"), "email");
  assertEquals(input?.getAttribute("maxlength"), "12");
});

Deno.test("preact textarea field: builds a textarea with default rows 4 and no inputmode", () => {
  const { root } = build(
    TextareaField as never,
    QUESTION_TYPE.textarea,
    "regels",
  );
  const input = firstField(root);
  assertEquals(input?.tagName.toLowerCase(), "textarea");
  assertEquals(input?.getAttribute("rows"), "4");
  assertEquals(input?.getAttribute("inputmode"), null);
  assertEquals(inputValue(input as Element), "regels");
});

Deno.test("preact textarea field: question rows override the default", () => {
  const { root } = build(TextareaField as never, QUESTION_TYPE.textarea, "", {
    rows: 8,
  });
  assertEquals(firstField(root)?.getAttribute("rows"), "8");
});

Deno.test("preact textarea field: input event reports the raw value", async () => {
  const { root, sets } = build(
    TextareaField as never,
    QUESTION_TYPE.textarea,
    "",
  );
  await typeIn(firstField(root), "regel één");
  assertEquals(sets, ["regel één"]);
});

Deno.test("preact year field: input strips non-digits and caps at four characters", async () => {
  const { root, sets } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "20ab24xyz");
  assertEquals(inputValue(input as Element), "2024");
  assertEquals(sets, ["2024"]);
  assertEquals(input?.getAttribute("maxlength"), "4");
  assertEquals(input?.getAttribute("pattern"), "[0-9]{4}");
  assertEquals(input?.getAttribute("inputmode"), "numeric");
});

Deno.test("preact year field: no live region is mounted while the input is valid or empty", () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  assert(noErrorYet(root));
  assertEquals(root.querySelector('[role="status"]'), null);
});

Deno.test("preact year field: typing a partial year never shows the error (soft validation)", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "2");
  assert(noErrorYet(root));
  assertEquals(input?.getAttribute("aria-invalid"), "false");
  assertEquals(input?.getAttribute("aria-describedby"), null);
  await typeIn(input, "202");
  assert(noErrorYet(root));
  assertEquals(input?.getAttribute("aria-invalid"), "false");
});

Deno.test("preact year field: blurring with a partial year shows the error, aria-invalid and aria-describedby", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "202");
  await blurIn(input);
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  assertEquals(
    input?.getAttribute("aria-describedby"),
    "veld-test-vraag-fout",
  );
  const error = errorElement(root);
  assertEquals(error.getAttribute("id"), "veld-test-vraag-fout");
  assertEquals(error.getAttribute("role"), "status");
});

Deno.test("preact year field: a complete but out-of-range year shows the error without waiting for blur", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "", {
    min: 2000,
    max: 2010,
  });
  const input = firstField(root);
  assert(input);
  await typeIn(input, "2011");
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  assert(noErrorYet(root) === false);
});

Deno.test("preact year field: correcting the input after a blur error hides the error again", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "202");
  await blurIn(input);
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  await typeIn(input, "2024");
  assert(noErrorYet(root));
  assertEquals(input?.getAttribute("aria-invalid"), "false");
  assertEquals(input?.getAttribute("aria-describedby"), null);
});

Deno.test("preact year field: invalid years are not saved (defect fix)", async () => {
  const { root, sets } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "202");
  assertEquals(sets, [""]);
  assertEquals(inputValue(input as Element), "202");
});

Deno.test("preact year field: editing a valid year back to incomplete clears the saved answer", async () => {
  const { root, sets } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "2024");
  await typeIn(input, "202");
  assertEquals(sets, ["2024", ""]);
});

Deno.test("preact year field: a valid year within default bounds never mounts the error", async () => {
  const { root, sets } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "2024");
  assertEquals(sets, ["2024"]);
  assertEquals(input?.getAttribute("aria-invalid"), "false");
  assert(noErrorYet(root));
});

Deno.test("preact year field: error message names the default range 1950 to current year plus six", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "1000");
  const max = new Date().getFullYear() + 6;
  assertEquals(
    errorElement(root).textContent,
    `Vul een jaartal tussen 1950 en ${max} in.`,
  );
});

Deno.test("preact year field: question min and max override the range validation", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "", {
    min: 2000,
    max: 2010,
  });
  const input = firstField(root);
  assert(input);
  await typeIn(input, "2011");
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  await typeIn(input, "2005");
  assertEquals(input?.getAttribute("aria-invalid"), "false");
});

Deno.test("preact year field: empty input is not invalid, even after a blur", async () => {
  const { root } = build(YearField as never, QUESTION_TYPE.year, "");
  const input = firstField(root);
  assert(input);
  await typeIn(input, "202");
  await blurIn(input);
  await typeIn(input, "");
  assertEquals(input?.getAttribute("aria-invalid"), "false");
  assert(noErrorYet(root));
});
