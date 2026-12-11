import { isPresent } from "../guards.ts";

export function focusIsOn(element: HTMLElement | null): boolean {
  return isPresent(element) && document.activeElement === element;
}

export function focusIsWithin(panel: HTMLElement | null): boolean {
  const active = document.activeElement;
  return isPresent(panel) && isPresent(active) && panel.contains(active);
}
