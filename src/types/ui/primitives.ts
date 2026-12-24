import type { ComponentChildren, RefObject } from "preact";
import type { ARIA_ROLE } from "../../constants/ui.ts";
import type { ResolvedOption } from "../locale.ts";

export interface PrimitiveChildrenProps {
  children: ComponentChildren;
}

export interface ActionsProps extends PrimitiveChildrenProps {
  stacked?: boolean;
}

export type CardHelpProps = PrimitiveChildrenProps;

export type ChoicesRole =
  | typeof ARIA_ROLE.group
  | typeof ARIA_ROLE.radiogroup;

export interface ChoicesProps extends PrimitiveChildrenProps {
  role?: ChoicesRole;
  labelledBy?: string;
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

export type CardProps = PrimitiveChildrenProps;

export type CardHeadProps = PrimitiveChildrenProps;

export interface CardTitleProps extends PrimitiveChildrenProps {
  id?: string;
}

export interface VisuallyHiddenProps extends PrimitiveChildrenProps {
  id?: string;
}

export type LoadingProps = PrimitiveChildrenProps;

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
