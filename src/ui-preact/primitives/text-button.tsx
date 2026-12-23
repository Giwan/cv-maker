import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { BUTTON_CLASS, BUTTON_TYPE } from "../../constants/ui.ts";
import type {
  TextButtonProps,
  TextButtonVariant,
  TextButtonVariantProps,
} from "../../types/ui/fields.ts";
import type { ButtonIconProps } from "../../types/ui/primitives.ts";
import { CvText } from "../cv-text.tsx";
import { isPresent } from "../../guards.ts";
import { Icon } from "./icon.tsx";

function ButtonIcon({ path, size }: ButtonIconProps) {
  if (!isPresent(path)) return null;
  return <Icon path={path} size={size} />;
}

function buttonClass(
  className: string | undefined,
  variant: TextButtonVariant,
): string {
  return className ?? BUTTON_CLASS[variant];
}

function ariaCurrentStep(current: boolean): "step" | undefined {
  return current ? "step" : undefined;
}

function ariaCurrentFor(
  current: boolean,
  currentPage: boolean,
): "step" | "page" | undefined {
  return currentPage ? "page" : ariaCurrentStep(current);
}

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
    currentPage = false,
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
      class={buttonClass(className, variant)}
      aria-label={ariaLabel}
      aria-current={ariaCurrentFor(current, currentPage)}
      disabled={disabled}
      ref={buttonRef}
      onClick={onClick}
    >
      <ButtonIcon path={iconPath} size={iconSize} />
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
