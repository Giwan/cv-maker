import { assertEquals } from "./assert.ts";
import { fixtureConceptWithoutPhoto } from "./char-pdf-fixtures.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import { templateSettingFor } from "../src/ui-preact/template-setting.ts";

const ignore = () => {};

Deno.test("templateSettingFor: zonder concept is er geen instelling", () => {
  assertEquals(templateSettingFor(null, ignore), undefined);
});

Deno.test("templateSettingFor: een concept zonder sjabloon toont klassiek", () => {
  const setting = templateSettingFor(fixtureConceptWithoutPhoto(), ignore);
  assertEquals(setting?.current, TEMPLATE_ID.classic);
  assertEquals(setting?.onChoose, ignore);
});

Deno.test("templateSettingFor: het gekozen sjabloon is actief", () => {
  const base = fixtureConceptWithoutPhoto();
  const concept = { ...base, ui: { ...base.ui, templateId: TEMPLATE_ID.teal } };
  assertEquals(templateSettingFor(concept, ignore)?.current, TEMPLATE_ID.teal);
});
