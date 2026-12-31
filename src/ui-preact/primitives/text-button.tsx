import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { BUTTON_CLASS, BUTTON_TYPE } from "../../constants/ui.ts";
import type {
  ButtonProps,
  ButtonVariant,
  ButtonVariantProps,
} from "../../types/ui/fields.ts";
import type { ButtonIconProps } from "../../types/ui/primitives.ts";
import { CvText } from "../cv-text.tsx";
import { isPresent } from "../../guards.ts";
import { classNames } from "../class-names.ts";
import { Icon } from "./icon.tsx";

function ButtonIcon({ path, size }: ButtonIconProps) {
  if (!isPresent(path)) return null;
  return <Icon path={path} size={size} />;
}

function buttonClass(
  className: string | undefined,
  variant: ButtonVariant | undefined,
): string {
  const variantClass = isPresent(variant) ? BUTTON_CLASS[variant] : undefined;
  return classNames(variantClass, className);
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

export function Button(
  {
    type = BUTTON_TYPE.button,
    id,
    className,
    variant,
    iconPath,
    iconSize = 16,
    label,
    ariaLabel,
    ariaHaspopup,
    ariaPressed,
    disabled = false,
    current = false,
    currentPage = false,
    children,
    buttonRef,
    onClick,
  }: ButtonProps,
) {
  return (
    <button
      type={type}
      id={id}
      tabindex={WEBKIT_TABINDEX}
      class={buttonClass(className, variant)}
      aria-label={ariaLabel}
      aria-haspopup={ariaHaspopup}
      aria-pressed={ariaPressed}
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

export function TextButton({ variant = "text", ...props }: ButtonProps) {
  return <Button {...props} variant={variant} />;
}

export function FilledButton(props: ButtonVariantProps) {
  return <Button {...props} variant="filled" />;
}

export function OutlinedButton(props: ButtonVariantProps) {
  return <Button {...props} variant="outlined" />;
}
