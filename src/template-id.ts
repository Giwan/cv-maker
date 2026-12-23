import { DEFAULT_TEMPLATE_ID, TEMPLATE_IDS } from "./constants/templates.ts";
import type { TemplateId } from "./types/template.ts";

export function isTemplateId(value: unknown): value is TemplateId {
  return (TEMPLATE_IDS as readonly unknown[]).includes(value);
}

export function templateIdOrDefault(value: unknown): TemplateId {
  return isTemplateId(value) ? value : DEFAULT_TEMPLATE_ID;
}
