import { assert, assertEquals } from "./assert.ts";
import { SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import { hasContent, isEmpty } from "../src/guards.ts";
import {
  corpusReadabilityIssues,
  userFacingTexts,
} from "../src/locales/text-corpus.ts";

Deno.test("de tekstcorpus dekt ui-, pdf-, site- en vragenteksten", () => {
  const texts = userFacingTexts();
  assert(hasContent(texts), "corpus is leeg");
  const keys = new Set(texts.map((entry) => `${entry.locale}:${entry.path}`));
  for (const locale of SUPPORTED_LOCALES) {
    assert(keys.has(`${locale}:ui.start.subtitle`), `ui mist ${locale}`);
    assert(keys.has(`${locale}:pdf.sections.work`), `pdf mist ${locale}`);
    assert(keys.has(`${locale}:site.pages.home.title`), `site mist ${locale}`);
    assert(
      keys.has(`${locale}:questions.steps[0].title`),
      `vragen mist ${locale}`,
    );
  }
});

Deno.test("gelokaliseerde vragen leveren per taal een eigen tekst", () => {
  const texts = userFacingTexts().filter((entry) =>
    entry.path === "questions.steps[0].questions[0].label"
  );
  assertEquals(texts.length, SUPPORTED_LOCALES.length);
  const locales = texts.map((entry) => entry.locale).sort();
  assertEquals(locales, [...SUPPORTED_LOCALES].sort());
});

Deno.test("alle gebruikersteksten blijven binnen het leesbaarheidsbudget", () => {
  const failures = corpusReadabilityIssues();
  const report = failures.flatMap((failure) =>
    failure.issues.map((issue) =>
      `${failure.locale} ${failure.path} ${issue.kind}=${issue.value}`
    )
  ).join("\n");
  assert(isEmpty(failures), `teksten onder budget:\n${report}`);
});

Deno.test("elke corpusregel heeft een pad, taal en niet-lege tekst", () => {
  for (const entry of userFacingTexts()) {
    assert(hasContent(entry.path), `pad ontbreekt: ${entry.text}`);
    assert(SUPPORTED_LOCALES.includes(entry.locale));
    assert(hasContent(entry.text), `lege tekst op ${entry.path}`);
  }
});
