import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import type {
  ButtonIconProps,
  TextButtonProps,
} from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";

export function ButtonIcon({ path, size }: ButtonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function TextButton(
  {
    type = "button",
    id,
    className = "text-button",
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
      class={className}
      aria-label={ariaLabel}
      aria-current={current ? "step" : undefined}
      disabled={disabled}
      ref={buttonRef}
      onClick={() => onClick?.()}
    >
      {iconPath ? <ButtonIcon path={iconPath} size={iconSize} /> : null}
      {children ?? <CvText text={label} />}
    </button>
  );
}
