import type { RefObject } from "preact";
import { useEffect } from "preact/hooks";
import { DIALOG_KEY } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import { restoreFocus } from "./dom-focus.ts";
import { trapTabKey } from "./focus-trap.ts";

const INERT_ATTRIBUTE = "inert";

function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.escape;
}

function shouldInertSibling(sibling: Element, dialogBranch: Element): boolean {
  return sibling !== dialogBranch && !sibling.hasAttribute(INERT_ATTRIBUTE);
}

function inertSiblingElements(element: Element, inerted: Element[]): void {
  const parent = element.parentElement;
  if (!isPresent(parent)) return;
  for (const sibling of [...parent.children]) {
    if (!shouldInertSibling(sibling, element)) continue;
    sibling.setAttribute(INERT_ATTRIBUTE, "");
    inerted.push(sibling);
  }
}

function inertBackground(start: Element): () => void {
  const inerted: Element[] = [];
  let current: Element | null = start;
  while (isPresent(current)) {
    inertSiblingElements(current, inerted);
    current = current.parentElement;
  }
  return () => {
    for (const element of inerted) element.removeAttribute(INERT_ATTRIBUTE);
  };
}

export function useDialogFocus(
  backdrop: RefObject<HTMLElement>,
  initialFocus: RefObject<HTMLElement>,
): void {
  useEffect(() => {
    const restoreInert = isPresent(backdrop.current)
      ? inertBackground(backdrop.current)
      : () => {};
    const previouslyFocused = document.activeElement as HTMLElement | null;
    initialFocus.current?.focus();
    return () => {
      restoreInert();
      restoreFocus(previouslyFocused);
    };
  }, []);
}

export function dialogKeyDown(
  event: KeyboardEvent,
  panel: HTMLElement | null,
  onClose: () => void,
  busy = false,
): void {
  if (isEscapeKey(event)) {
    event.stopPropagation();
    if (!busy) onClose();
    return;
  }
  if (isPresent(panel)) {
    trapTabKey(event, panel);
    event.stopPropagation();
  }
}
