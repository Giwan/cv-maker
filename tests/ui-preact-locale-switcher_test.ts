import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { isString } from "../src/guards.ts";
import {
  checkedOf,
  checkIn,
  createPreactDocument,
  inputValue,
  renderInto,
} from "./preact-harness.ts";
import { DEFAULT_LOCALE } from "../src/constants/locale.ts";
import { TRANSLATE_ICON_PATH } from "../src/constants/icons.ts";
import { stringsFor } from "../src/locales.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import { LocaleSwitcher } from "../src/ui-preact/locale-switcher.tsx";
import type { Locale } from "../src/types/locale.ts";
import type { UiLocale } from "../src/types/ui/locale.ts";

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} is missing from the test fixture`);
  return element;
}

function renderSwitcher(active: Locale = DEFAULT_LOCALE) {
  const doc = createPreactDocument();
  const chosen: Locale[] = [];
  const value: UiLocale = {
    locale: active,
    strings: stringsFor(active),
    setLocale: (locale) => chosen.push(locale),
  };
  const root = renderInto(
    doc,
    h(UiLocaleContext.Provider as never, { value }, [
      h(LocaleSwitcher as never, {} as never),
    ]) as never,
  );
  return { root, chosen };
}

function radiosIn(root: Element): Element[] {
  return [...root.querySelectorAll('input[type="radio"]')] as Element[];
}

Deno.test("locale switcher: exposes both languages directly as a labelled radio group", () => {
  const { root } = renderSwitcher();
  const group = must(root.querySelector('[role="radiogroup"]'), "radio group");
  assertEquals(group.getAttribute("aria-label"), "Language");
  assertEquals(root.querySelector("select"), null);

  const radios = radiosIn(group);
  assertEquals(radios.length, 2);
  assertEquals(
    radios.map((radio) => inputValue(radio)),
    ["nl-NL", "en-GB"],
  );
  assertEquals(checkedOf(radios[0]), false);
  assertEquals(checkedOf(radios[1]), true);
  assertEquals(radios[1].getAttribute("tabindex"), "0");

  const labels = [
    ...group.querySelectorAll(".locale-switcher__text"),
  ] as Element[];
  assertEquals(
    labels.map((label) => label.getAttribute("lang")),
    ["nl-NL", "en-GB"],
  );
  const fullNames = [...group.querySelectorAll(".locale-switcher__full")]
    .map((label) => label.textContent);
  assertEquals(fullNames, ["Nederlands", "English"]);
  const shortNames = [...group.querySelectorAll(".locale-switcher__short")]
    .map((label) => label.textContent);
  assertEquals(shortNames, ["NL", "EN"]);
  assertEquals(
    radios.map((radio) => radio.getAttribute("aria-label")),
    ["Nederlands (NL)", "English (EN)"],
  );
  const groupNames = radios.map((radio) => radio.getAttribute("name"));
  assert(isString(groupNames[0]));
  assertEquals(groupNames[0] === groupNames[1], true);
});

Deno.test("locale switcher: a translate icon sits beside the radio group", () => {
  const { root } = renderSwitcher();
  const icon = must(
    root.querySelector(".locale-switcher-field > .locale-switcher__icon"),
    "translate icon",
  );
  const group = must(root.querySelector('[role="radiogroup"]'), "radio group");

  assertEquals(
    icon.querySelector("path")?.getAttribute("d"),
    TRANSLATE_ICON_PATH,
  );
  assert(group.querySelector(".locale-switcher__icon") === null);
});

Deno.test("locale switcher: selecting the visible alternative chooses that locale", async () => {
  const { root, chosen } = renderSwitcher("nl-NL");
  await checkIn(radiosIn(root)[1], true);
  assertEquals(chosen, ["en-GB"]);
});
