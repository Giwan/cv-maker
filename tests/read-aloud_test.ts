import { assertEquals } from "./assert.ts";
import { utteranceText, voiceForLocale } from "../src/read-aloud.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";

Deno.test("de voorlees tekst voegt label en help samen", () => {
  assertEquals(
    utteranceText(["Wat is je naam?", "Vul je volledige naam in."]),
    "Wat is je naam? Vul je volledige naam in.",
  );
});

Deno.test("ontbrekende en lege tekstdelen worden overgeslagen", () => {
  assertEquals(
    utteranceText(["Label", undefined, "  ", "Help."]),
    "Label Help.",
  );
  assertEquals(utteranceText([undefined, "  "]), undefined);
});

Deno.test("de stemkeuze matcht eerst exact en dan op taal", () => {
  const voices = [
    { lang: "en-US" },
    { lang: "nl-NL" },
    { lang: "nl-BE" },
  ];
  assertEquals(voiceForLocale(DUTCH_LOCALE, voices)?.lang, "nl-NL");
  assertEquals(voiceForLocale(BRITISH_ENGLISH_LOCALE, voices)?.lang, "en-US");
  assertEquals(voiceForLocale("nl-NL", [{ lang: "nl-BE" }])?.lang, "nl-BE");
  assertEquals(voiceForLocale(DUTCH_LOCALE, [{ lang: "de-DE" }]), undefined);
});

Deno.test("de stemkeuze negeert hoofdlettergebruik", () => {
  assertEquals(
    voiceForLocale(DUTCH_LOCALE, [{ lang: "nl-nl" }])?.lang,
    "nl-nl",
  );
});
