import type { TemplateId } from "../template.ts";

export interface TemplateSetting {
  current: TemplateId;
  onChoose: (templateId: TemplateId) => void;
}

export interface TemplatePageProps {
  template: TemplateSetting;
  onClose: () => void;
}

export interface TemplatePageActionsProps {
  onClose: () => void;
}

export interface TemplateChoicesProps {
  template: TemplateSetting;
}

export interface TemplateChoiceProps {
  option: TemplateId;
  current: TemplateId;
  groupName: string;
  onChoose: (templateId: TemplateId) => void;
}

export interface SidebarTemplateButtonProps {
  template?: TemplateSetting;
  open: boolean;
  onOpen: () => void;
}

export interface TemplatePageState {
  open: boolean;
  show: () => void;
  close: () => void;
}
