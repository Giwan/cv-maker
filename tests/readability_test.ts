import { assert, assertEquals } from "./assert.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import {
  rareWordRatio,
  readabilityIssues,
  textMetrics,
} from "../src/readability.ts";

Deno.test("text metrics tell words and sentences apart", () => {
  const metrics = textMetrics("Je naam en je adres.", DUTCH_LOCALE);
  assertEquals(metrics.words, 5);
  assertEquals(metrics.sentences, 1);
  assertEquals(metrics.avgWordsPerSentence, 5);
});

Deno.test("sentence splitting survives common abbreviations", () => {
  const metrics = textMetrics("Bijv. Amsterdam of Utrecht.", DUTCH_LOCALE);
  assertEquals(metrics.sentences, 1);
  assertEquals(metrics.words, 4);
});

Deno.test("syllables follow vowel groups", () => {
  const metrics = textMetrics("huis maken", DUTCH_LOCALE);
  assertEquals(metrics.avgSyllablesPerWord, 1.5);
});

Deno.test("rare words are measured against the given vocabulary", () => {
  const vocabulary = new Set(["de", "kat", "zit", "op", "mat"]);
  assertEquals(rareWordRatio("De kat zit op de mat.", vocabulary), 0);
  assertEquals(
    rareWordRatio("De kat zit op de mat met xylophone.", vocabulary),
    0.25,
  );
});

Deno.test("short labels sit below the assessment floor", () => {
  assertEquals(readabilityIssues("Opslaan", DUTCH_LOCALE), []);
});

Deno.test("a plain Dutch sentence passes the budget", () => {
  const issues = readabilityIssues(
    "Je kunt hier je naam en adres invullen. Daarna kies je je foto.",
    DUTCH_LOCALE,
  );
  assertEquals(issues, []);
});

Deno.test("one long winding sentence breaks the budget", () => {
  const text = `${Array(30).fill("woord").join(" ")}.`;
  const kinds = readabilityIssues(text, DUTCH_LOCALE).map((issue) =>
    issue.kind
  );
  assert(kinds.includes("sentence-length"), "expected sentence-length issue");
});

Deno.test("dense rare vocabulary breaks the budget", () => {
  const text =
    "Xylophone quixotic jamboree flibbertigibbet kazoo notwithstanding serpentine logogriph.";
  const kinds = readabilityIssues(text, BRITISH_ENGLISH_LOCALE).map(
    (issue) => issue.kind,
  );
  assert(kinds.includes("rare-words"), "expected rare-words issue");
});
