import { assert, assertEquals } from "./assert.ts";
import { TEMPLATE_IDS } from "../src/constants/templates.ts";
import { hasContent } from "../src/guards.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import {
  errorText,
  hasLocaleText,
  localeLanguageCode,
  localisedSet,
  pickLocale,
  resolveText,
  textInLocale,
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

Deno.test("start.storedDraftSummaryText: formats the save date", () => {
  const updatedAt = "2026-01-01T00:00:00.000Z";
  assertEquals(
    UI_EN_GB.start.storedDraftSummaryText(updatedAt),
    `Last saved on ${new Date(updatedAt).toLocaleString("en-GB")}.`,
  );
});

Deno.test("wizard.backToStartMessage: warns with and without a save", () => {
  assertEquals(
    UI_EN_GB.wizard.backToStartMessage(true),
    "Your details will not be kept. Save your CV as a PDF. You can open it again later and keep editing.",
  );
  assertEquals(
    UI_EN_GB.wizard.backToStartMessage(false),
    "Your details will not be kept.",
  );
});

Deno.test("export and photo failures: prefix the cause", () => {
  assertEquals(
    UI_EN_GB.preview.exportFailedText("boom"),
    "Saving failed: boom",
  );
  assertEquals(
    UI_EN_GB.photo.saveFailedText("boom"),
    "Saving the photo failed: boom",
  );
});

Deno.test("editor.importSummaryText: lists changes or stays generic", () => {
  assertEquals(
    UI_EN_GB.editor.importSummaryText({
      added: ["a", "b"],
      changed: [],
      removed: [],
    }),
    "Imported (2 new). Existing answers are kept.",
  );
  assertEquals(
    UI_EN_GB.editor.importSummaryText({ added: [], changed: [], removed: [] }),
    "Imported. Existing answers are kept.",
  );
});

Deno.test("editor option labels: number options from one", () => {
  assertEquals(UI_EN_GB.editor.optionIndexLabel(0), "Option 1");
  assertEquals(
    UI_EN_GB.editor.optionLocaleAriaLabel(1, "English"),
    "Option 2 — English",
  );
  assertEquals(UI_EN_GB.editor.removeOptionAriaLabel(2), "Remove option 3");
});

Deno.test("shutdown and locale notices: format their messages", () => {
  assertEquals(
    UI_EN_GB.shutdown.failedText("boom"),
    "Quitting failed: boom",
  );
  assertEquals(
    UI_EN_GB.locale.fallbackNotice("Nederlands"),
    "The questions are only available in Nederlands.",
  );
});

Deno.test("dictionary fallbacks: cover the remaining entries in both locales", () => {
  assertEquals(
    UI_EN_GB.validation[VALIDATION_ERROR.unknown](),
    "Unknown validation error.",
  );
  assertEquals(
    UI_EN_GB.errors[UI_ERROR.exportMissingPath](),
    "The desktop export did not return a path.",
  );
  assertEquals(
    UI_NL_NL.validation[VALIDATION_ERROR.unknown](),
    "Onbekende validatiefout.",
  );
  assertEquals(
    UI_NL_NL.errors[UI_ERROR.exportMissingPath](),
    "De desktop-export gaf geen pad terug.",
  );
  assertEquals(UI_NL_NL.shutdown.failedText("boom"), "Afsluiten mislukt: boom");
  assertEquals(
    UI_NL_NL.locale.fallbackNotice("English"),
    "De vragen zijn alleen in English beschikbaar.",
  );
});

Deno.test("textInLocale: returns the raw string, the locale text or empty", () => {
  assertEquals(textInLocale(undefined, "en-GB"), "");
  assertEquals(textInLocale("hello", "en-GB"), "hello");
  assertEquals(textInLocale({ "nl-NL": "hallo" }, "en-GB"), "");
  assertEquals(
    textInLocale({ "nl-NL": "hallo", "en-GB": "hello" }, "en-GB"),
    "hello",
  );
});

Deno.test("hasLocaleText: checks string and record forms", () => {
  assertEquals(hasLocaleText("hello", "en-GB"), true);
  assertEquals(hasLocaleText("", "en-GB"), false);
  assertEquals(hasLocaleText(undefined, "en-GB"), false);
  assertEquals(hasLocaleText({ "en-GB": "hello" }, "en-GB"), true);
  assertEquals(hasLocaleText({ "en-GB": "" }, "en-GB"), false);
  assertEquals(hasLocaleText({ "nl-NL": "hallo" }, "en-GB"), false);
});

Deno.test("localisedSet: sets, deletes and short-circuits canonical strings", () => {
  assertEquals(localisedSet(undefined, "en-GB", "nl-NL", "hello"), {
    "en-GB": "hello",
  });
  assertEquals(localisedSet({ "en-GB": "hello" }, "en-GB", "nl-NL", ""), {});
  assertEquals(localisedSet("oud", "nl-NL", "nl-NL", "nieuw"), "nieuw");
  assertEquals(localisedSet("oud", "en-GB", "nl-NL", "new"), {
    "nl-NL": "oud",
    "en-GB": "new",
  });
});
