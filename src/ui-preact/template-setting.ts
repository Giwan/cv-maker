import { isPresent } from "../guards.ts";
import { templateIdOrDefault } from "../template-id.ts";
import type { ConceptFile } from "../types/session.ts";
import type { TemplateId } from "../types/template.ts";
import type { TemplateSetting } from "../types/ui/template.ts";

export function templateSettingFor(
  concept: ConceptFile | null,
  onChoose: (templateId: TemplateId) => void,
): TemplateSetting | undefined {
  if (!isPresent(concept)) return undefined;
  return { current: templateIdOrDefault(concept.ui.templateId), onChoose };
}
