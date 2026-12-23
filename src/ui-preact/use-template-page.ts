import { useState } from "preact/hooks";
import type { TemplatePageState } from "../types/ui/template.ts";

export function useTemplatePage(): TemplatePageState {
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  const close = () => setOpen(false);
  return { open, show, close };
}
