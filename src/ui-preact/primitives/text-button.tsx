import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { BUTTON_CLASS, BUTTON_TYPE } from "../../constants/ui.ts";
import type {
  TextButtonProps,
  TextButtonVariantProps,
} from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { Icon } from "./icon.tsx";

export function TextButton(
  {
    type = BUTTON_TYPE.button,
    id,
    className,
    variant = "text",
    iconPath,
    iconSize = 16,
    label,
    ariaLabel,
    disabled = false,
    current = false,
    children,
    buttonRef,
    onClick,
  }: TextButtonProps,
) {
  return (
    <button
      type={type}
      id={id}
      tabindex={WEBKIT_TABINDEX}
      class={className ?? BUTTON_CLASS[variant]}
      aria-label={ariaLabel}
      aria-current={current ? "step" : undefined}
      disabled={disabled}
      ref={buttonRef}
      onClick={() => onClick?.()}
    >
      {iconPath ? <Icon path={iconPath} size={iconSize} /> : null}
      {children ?? <CvText text={label} />}
    </button>
  );
}

export function FilledButton(props: TextButtonVariantProps) {
  return <TextButton {...props} variant="filled" />;
}

export function OutlinedButton(props: TextButtonVariantProps) {
  return <TextButton {...props} variant="outlined" />;
}
