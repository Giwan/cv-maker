import type { ComponentChildren } from "preact";

export interface NoticeProps {
  iconPath?: string;
  ok?: boolean;
  children: ComponentChildren;
}

export interface NoticeIconProps {
  path?: string;
}
