import { DIALOG_KEY } from "../constants/ui.ts";
import { isEmpty, isPresent } from "../guards.ts";
import type { FocusBounds, TabWrapEdges } from "../types/ui/panels.ts";
import { focusIsOn } from "./dom-focus.ts";

const FOCUSABLE_SELECTOR =
  'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function isTabKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.tab;
}

function isGoingBackwards(event: KeyboardEvent): boolean {
  return event.shiftKey;
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => !element.hasAttribute("disabled"),
  );
}

function getFirstAndLast(items: HTMLElement[]): FocusBounds {
  const first = items[0];
  const last = items[items.length - 1];
  return { first, last };
}

function wrapEdgesInDirectionOf(
  bounds: FocusBounds,
  goingBackwards: boolean,
): TabWrapEdges {
  return goingBackwards
    ? { exitEdge: bounds.first, entryEdge: bounds.last }
    : { exitEdge: bounds.last, entryEdge: bounds.first };
}

export function canTrapPanelKeys(
  open: boolean,
  panel: HTMLElement | null,
): panel is HTMLElement {
  return open && isPresent(panel);
}

export function trapTabKey(event: KeyboardEvent, panel: HTMLElement): void {
  if (!isTabKey(event)) return;
  const items = focusableIn(panel);
  if (isEmpty(items)) return;

  const { exitEdge, entryEdge } = wrapEdgesInDirectionOf(
    getFirstAndLast(items),
    isGoingBackwards(event),
  );
  if (!focusIsOn(exitEdge)) return;
  event.preventDefault();
  entryEdge.focus();
}
