import type { IconFieldLabelProps } from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { FieldLabel } from "../primitives/field-label.tsx";
import { Icon } from "../primitives/icon.tsx";

export function IconFieldLabel(
  { id, label, iconPath }: IconFieldLabelProps,
) {
  return (
    <FieldLabel id={id}>
      <Icon
        path={iconPath}
        size={16}
        className="field-label__icon"
      />
      <CvText text={label} />
    </FieldLabel>
  );
}
