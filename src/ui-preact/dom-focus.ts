import { isPresent } from "../guards.ts";

export function focusIsOn(element: HTMLElement | null): boolean {
  return isPresent(element) && document.activeElement === element;
}

export function focusIsWithin(panel: HTMLElement | null): boolean {
  const active = document.activeElement;
  return isPresent(panel) && isPresent(active) && panel.contains(active);
}

export function restoreFocus(element: HTMLElement | null): void {
  element?.focus?.({ preventScroll: true });
}

export function focusById(id: string): void {
  (document.getElementById(id) as HTMLElement | null)?.focus();
}
