import { TEMPLATE_ID } from "../../constants/templates.ts";
import { orElse } from "../../guards.ts";
import { templateIdOrDefault } from "../../template-id.ts";
import type { Template, TemplateId } from "../../types/template.ts";
import { CLASSIC_THEME } from "./classic.ts";
import { CLASSIC_RIGHT_THEME } from "./classic-right.ts";
import { renderSidebarLayout } from "./sidebar-layout.ts";
import { TEAL_THEME } from "./teal.ts";

const CLASSIC_TEMPLATE: Template = {
  id: TEMPLATE_ID.classic,
  theme: CLASSIC_THEME,
  render: renderSidebarLayout,
};

const TEMPLATES: readonly Template[] = [
  CLASSIC_TEMPLATE,
  {
    id: TEMPLATE_ID.classicRight,
    theme: CLASSIC_RIGHT_THEME,
    render: renderSidebarLayout,
  },
  { id: TEMPLATE_ID.teal, theme: TEAL_THEME, render: renderSidebarLayout },
];

function hasId(id: TemplateId) {
  return (template: Template): boolean => template.id === id;
}

export function templateFor(id: unknown): Template {
  const known = templateIdOrDefault(id);
  return orElse(TEMPLATES.find(hasId(known)), CLASSIC_TEMPLATE);
}
