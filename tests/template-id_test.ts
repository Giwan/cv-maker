import { assertEquals } from "./assert.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import { isTemplateId, templateIdOrDefault } from "../src/template-id.ts";

Deno.test("templateIdOrDefault keeps a known id and falls back otherwise", () => {
  assertEquals(templateIdOrDefault(TEMPLATE_ID.teal), TEMPLATE_ID.teal);
  assertEquals(templateIdOrDefault("toekomstig"), TEMPLATE_ID.classic);
  assertEquals(templateIdOrDefault(undefined), TEMPLATE_ID.classic);
  assertEquals(isTemplateId(3), false);
});
