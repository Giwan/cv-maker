import { TEMPLATE_ID } from "../../constants/templates.ts";
import { orElse } from "../../guards.ts";
import { templateIdOrDefault } from "../../template-id.ts";
import type {
  Template,
  TemplateId,
  TemplateTheme,
} from "../../types/template.ts";
import { CLASSIC_THEME } from "./classic.ts";
import { CLASSIC_RIGHT_THEME } from "./classic-right.ts";
import { BURGUNDY_THEME } from "./burgundy.ts";
import { BURGUNDY_RIGHT_THEME } from "./burgundy-right.ts";
import { FOREST_THEME } from "./forest.ts";
import { FOREST_RIGHT_THEME } from "./forest-right.ts";
import { MINIMAL_THEME } from "./minimal.ts";
import { renderSidebarLayout } from "./sidebar-layout.ts";
import { TEAL_THEME } from "./teal.ts";
import { TEAL_RIGHT_THEME } from "./teal-right.ts";

function sidebarTemplate(id: TemplateId, theme: TemplateTheme): Template {
  return { id, theme, render: renderSidebarLayout };
}

const CLASSIC_TEMPLATE = sidebarTemplate(TEMPLATE_ID.classic, CLASSIC_THEME);

const TEMPLATES: readonly Template[] = [
  CLASSIC_TEMPLATE,
  sidebarTemplate(TEMPLATE_ID.classicRight, CLASSIC_RIGHT_THEME),
  sidebarTemplate(TEMPLATE_ID.teal, TEAL_THEME),
  sidebarTemplate(TEMPLATE_ID.tealRight, TEAL_RIGHT_THEME),
  sidebarTemplate(TEMPLATE_ID.burgundy, BURGUNDY_THEME),
  sidebarTemplate(TEMPLATE_ID.burgundyRight, BURGUNDY_RIGHT_THEME),
  sidebarTemplate(TEMPLATE_ID.forest, FOREST_THEME),
  sidebarTemplate(TEMPLATE_ID.forestRight, FOREST_RIGHT_THEME),
  sidebarTemplate(TEMPLATE_ID.minimal, MINIMAL_THEME),
];

function hasId(id: TemplateId) {
  return (template: Template): boolean => template.id === id;
}

export function templateFor(id: unknown): Template {
  const known = templateIdOrDefault(id);
  return orElse(TEMPLATES.find(hasId(known)), CLASSIC_TEMPLATE);
}
