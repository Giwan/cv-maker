import { useEffect, useRef } from "preact/hooks";
import { UI_CLASS } from "../../constants/ui.ts";
import type { ScreenTitleProps } from "../../types/ui/primitives.ts";

export function ScreenTitle(
  { children, focusKey, preventScroll = true }: ScreenTitleProps,
) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    titleRef.current?.focus({ preventScroll });
  }, [focusKey, preventScroll]);
  return (
    <h1 ref={titleRef} class={UI_CLASS.screenTitle} tabindex={-1}>
      {children}
    </h1>
  );
}
