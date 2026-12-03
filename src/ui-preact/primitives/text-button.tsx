import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import type { TextButtonProps } from "../../types/ui/fields.ts";

function ButtonIcon({ path, size }: { path: string; size: number }) {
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
    className = "text-button",
    iconPath,
    iconSize = 16,
    label,
    ariaLabel,
    onClick,
  }: TextButtonProps,
) {
  return (
    <button
      type={type}
      tabindex={WEBKIT_TABINDEX}
      class={className}
      aria-label={ariaLabel}
      onClick={() => onClick?.()}
    >
      {iconPath ? <ButtonIcon path={iconPath} size={iconSize} /> : null}
      {label}
    </button>
  );
}
