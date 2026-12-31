import type { ComponentChildren, RefObject } from "preact";
import type { ARIA_ROLE, HEADING_TAG } from "../../constants/ui.ts";
import type { ResolvedOption } from "../locale.ts";

export interface PrimitiveChildrenProps {
  children: ComponentChildren;
}

export interface ActionsProps extends PrimitiveChildrenProps {
  stacked?: boolean;
}

export interface CardHelpProps extends PrimitiveChildrenProps {
  id?: string;
}

export type ChoicesRole =
  | typeof ARIA_ROLE.group
  | typeof ARIA_ROLE.radiogroup;

export interface ChoicesProps extends PrimitiveChildrenProps {
  role?: ChoicesRole;
  labelledBy?: string;
  describedBy?: string;
}

export interface FieldLabelProps extends PrimitiveChildrenProps {
  id?: string;
}

export type AriaAlertStatusRole =
  | typeof ARIA_ROLE.alert
  | typeof ARIA_ROLE.status;

export interface FieldErrorProps extends PrimitiveChildrenProps {
  id?: string;
  role?: AriaAlertStatusRole;
}

export interface ErrorNoticeProps {
  error?: string | null;
  id?: string;
  role?: AriaAlertStatusRole;
}

export interface ButtonIconProps {
  path?: string;
  size: number;
}

export interface IconProps {
  path: string;
  size: number;
  className?: string;
}

export interface ScreenTitleProps extends PrimitiveChildrenProps {
  focusKey?: unknown;
  preventScroll?: boolean;
}

export type ScreenHeaderProps = PrimitiveChildrenProps;

export type ScreenSubtitleProps = PrimitiveChildrenProps;

export type CardRole = typeof ARIA_ROLE.alert | typeof ARIA_ROLE.group;

export interface CardProps extends PrimitiveChildrenProps {
  className?: string;
  style?: string | Record<string, string>;
  dataQid?: string;
  role?: CardRole;
  labelledBy?: string;
  describedBy?: string;
}

export type CardHeadProps = PrimitiveChildrenProps;

export type CardTitleTag = (typeof HEADING_TAG)[keyof typeof HEADING_TAG];

export interface CardTitleProps extends PrimitiveChildrenProps {
  id?: string;
  hidden?: boolean;
  as?: CardTitleTag;
}

export interface VisuallyHiddenProps extends PrimitiveChildrenProps {
  id?: string;
}

export interface LocalStatusProps {
  text: string;
}

export type LoadingProps = PrimitiveChildrenProps;

export interface ModalDialogProps extends PrimitiveChildrenProps {
  labelledBy: string;
  describedBy?: string;
  initialFocus: RefObject<HTMLElement>;
  busy?: boolean;
  onCancel(): void;
}

export type NarrowScreenProps = PrimitiveChildrenProps;

export type AppFrameProps = PrimitiveChildrenProps;

export type AppBodyProps = PrimitiveChildrenProps;

export type AppMainProps = PrimitiveChildrenProps;

export type ErrorCardProps = PrimitiveChildrenProps;

export interface HiddenFileInputProps {
  id?: string;
  inputRef: RefObject<HTMLInputElement>;
  accept: string;
  ariaDescribedBy?: string;
  onChange: (input: HTMLInputElement) => void;
}

export interface OptionItemProps {
  option: ResolvedOption;
}

export interface SelectControlProps extends PrimitiveChildrenProps {
  id?: string;
  value: string;
  disabled?: boolean;
  autocomplete?: string;
  tabindex?: number;
  ariaLabel?: string;
  ariaLabelledby?: string;
  ariaDescribedby?: string;
  onChange(event: Event): void;
}
