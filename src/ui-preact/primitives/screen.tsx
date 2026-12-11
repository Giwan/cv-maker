import type {
  NarrowScreenProps,
  ScreenHeaderProps,
  ScreenSubtitleProps,
} from "../../types/ui/primitives.ts";

export function ScreenHeader({ children }: ScreenHeaderProps) {
  return <header class="app-header">{children}</header>;
}

export function ScreenSubtitle({ children }: ScreenSubtitleProps) {
  return <p class="screen-subtitle">{children}</p>;
}

export function NarrowScreen({ children }: NarrowScreenProps) {
  return <div class="narrow">{children}</div>;
}
