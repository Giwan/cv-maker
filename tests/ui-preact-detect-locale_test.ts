import { assertEquals } from "./assert.ts";
import { LOCALE_LAUNCH_PARAM } from "../src/constants/locale.ts";
import { detectLocale } from "../src/ui-preact/detect-locale.ts";

function replaceGlobal(name: string, value: unknown): () => void {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
  });
  return () => {
    if (original) Object.defineProperty(globalThis, name, original);
    else Reflect.deleteProperty(globalThis, name);
  };
}

function withBrowserEnvironment(
  navigatorValue: unknown,
  locationValue: unknown,
  run: () => void,
): void {
  const restoreNavigator = replaceGlobal("navigator", navigatorValue);
  const restoreLocation = replaceGlobal("location", locationValue);
  try {
    run();
  } finally {
    restoreLocation();
    restoreNavigator();
  }
}

Deno.test("detectLocale: the launch parameter precedes browser preferences", () => {
  withBrowserEnvironment(
    { languages: ["nl-NL"], language: "nl-NL" },
    { search: `?${LOCALE_LAUNCH_PARAM}=en-GB` },
    () => assertEquals(detectLocale(), "en-GB"),
  );
});

Deno.test("detectLocale: uses the first supported browser language preference", () => {
  withBrowserEnvironment(
    { languages: ["fr-FR", "en-US"], language: "nl-NL" },
    { search: "" },
    () => assertEquals(detectLocale(), "en-GB"),
  );
});

Deno.test("detectLocale: falls back to navigator.language when no preference list exists", () => {
  withBrowserEnvironment(
    { language: "en-US" },
    { search: "" },
    () => assertEquals(detectLocale(), "en-GB"),
  );
});

Deno.test("detectLocale: falls back to the default for unsupported browser languages", () => {
  withBrowserEnvironment(
    { languages: ["de-DE"], language: "fr-FR" },
    { search: "" },
    () => assertEquals(detectLocale(), "en-GB"),
  );
});
