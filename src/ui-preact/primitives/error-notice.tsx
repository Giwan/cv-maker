import { hasMessage } from "../../guards.ts";
import type { ErrorNoticeProps } from "../../types/ui/primitives.ts";
import { FieldError } from "./field-error.tsx";

export function ErrorNotice({ error, id, role }: ErrorNoticeProps) {
  if (!hasMessage(error)) return null;
  return <FieldError id={id} role={role}>{error}</FieldError>;
}
