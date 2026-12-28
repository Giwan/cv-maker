import { assert, assertEquals } from "./assert.ts";
import { TEMPLATE_IDS } from "../src/constants/templates.ts";
import { hasContent } from "../src/guards.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import {
  errorText,
  localeLanguageCode,
  pickLocale,
  resolveText,
  urlWithLocale,
} from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { validationFailureError } from "../src/validation-error.ts";
import { VALIDATION_ERROR } from "../src/constants/validation.ts";

Deno.test("localeLanguageCode: returns the base language subtag", () => {
  assertEquals(localeLanguageCode("en-GB"), "en");
  assertEquals(localeLanguageCode("nl-NL"), "nl");
});

Deno.test("pickLocale: prefers an exact supported locale", () => {
  assertEquals(pickLocale(["nl-NL", "en-GB"], SUPPORTED_LOCALES), "nl-NL");
});

Deno.test("pickLocale: matches a supported locale by base language", () => {
  assertEquals(pickLocale(["en-US"], SUPPORTED_LOCALES), "en-GB");
});

Deno.test("pickLocale: falls back to the default for unknown languages", () => {
  assertEquals(pickLocale(["de-DE"], SUPPORTED_LOCALES), "en-GB");
});

Deno.test("urlWithLocale: pins the launch locale without dropping the fragment", () => {
  assertEquals(
    urlWithLocale("http://localhost:8000/app?lang=en-GB#wizard", "nl-NL"),
    "http://localhost:8000/app?lang=nl-NL#wizard",
  );
});

Deno.test("resolveText: whitespace does not block locale fallback", () => {
  assertEquals(
    resolveText({ "nl-NL": "Ja", "en-GB": "   " }, "en-GB", "nl-NL"),
    "Ja",
  );
});

Deno.test("errorText: renders validation details in the active locale", () => {
  const cause = validationFailureError(UI_ERROR.invalidImportedQuestionSet, [{
    path: "steps[0].questions[0].qid",
    code: VALIDATION_ERROR.qidRequired,
  }]);
  assertEquals(
    errorText(cause, UI_EN_GB),
    "This question set is not valid: steps[0].questions[0].qid: qid is required.",
  );
});

Deno.test("questionCountText: uses singular and plural forms in both UI locales", () => {
  assertEquals(UI_NL_NL.editor.questionCountText(1), "1 vraag");
  assertEquals(UI_NL_NL.editor.questionCountText(2), "2 vragen");
  assertEquals(UI_EN_GB.editor.questionCountText(1), "1 question");
  assertEquals(UI_EN_GB.editor.questionCountText(2), "2 questions");
});

Deno.test("Dutch open actions use the neuter cv form consistently", () => {
  assertEquals(UI_NL_NL.done.openLabel, UI_NL_NL.start.openCardTitle);
  assertEquals(UI_NL_NL.done.openLabel, "Bestaand CV openen");
});

Deno.test("every template has a name in every UI locale", () => {
  for (const strings of [UI_EN_GB, UI_NL_NL]) {
    for (const id of TEMPLATE_IDS) {
      assert(hasContent(strings.template.names[id]), `${id} heeft geen naam`);
    }
    for (
      const text of [
        strings.template.openLabel,
        strings.template.pageTitle,
        strings.template.pageIntro,
        strings.template.groupLabel,
        strings.template.backLabel,
      ]
    ) {
      assert(hasContent(text));
    }
  }
});
