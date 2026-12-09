import { useEffect, useRef } from "preact/hooks";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { DIALOG_KEY } from "../constants/ui.ts";
import { isEmpty, isPresent } from "../guards.ts";
import type { ConfirmDialogProps } from "../types/ui/export.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";

const FOCUSABLE_SELECTOR =
  'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.escape;
}

function isTabKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.tab;
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => !element.hasAttribute("disabled"),
  );
}

function trapTabKey(event: KeyboardEvent, panel: HTMLElement): void {
  if (!isTabKey(event)) return;
  const items = focusableIn(panel);
  if (isEmpty(items)) return;
  const first = items[0];
  const last = items[items.length - 1];
  const backwards = event.shiftKey;
  const edge = backwards ? first : last;
  if (document.activeElement !== edge) return;
  event.preventDefault();
  (backwards ? last : first).focus();
}

function inertSiblingElements(element: Element, inerted: Element[]): void {
  const parent = element.parentElement;
  if (!isPresent(parent)) return;
  for (const sibling of [...parent.children]) {
    if (sibling === element || sibling.hasAttribute("inert")) continue;
    sibling.setAttribute("inert", "");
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
    for (const element of inerted) element.removeAttribute("inert");
  };
}

function restoreFocus(element: HTMLElement | null): void {
  if (!isPresent(element) || !isPresent(element.focus)) return;
  element.focus({ preventScroll: true });
}

export function ConfirmDialog(
  {
    title,
    message,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onCancel,
    saveLabel,
    onSave,
    busy = false,
    error,
  }: ConfirmDialogProps,
) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const offersSave = isPresent(saveLabel) && isPresent(onSave);

  useEffect(() => {
    const restoreInert = isPresent(backdropRef.current)
      ? inertBackground(backdropRef.current)
      : () => {};
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => {
      restoreInert();
      restoreFocus(previouslyFocused);
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (isEscapeKey(event)) {
      if (!busy) onCancel();
      return;
    }
    if (isPresent(panelRef.current)) trapTabKey(event, panelRef.current);
  };

  return (
    <div class="dialog-backdrop" ref={backdropRef}>
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        ref={panelRef}
        onKeyDown={onKeyDown}
      >
        <h2 class="dialog__title" id="dialog-title">
          <CvText text={title} />
        </h2>
        <p class="dialog__message" id="dialog-message">
          <CvText text={message} />
        </p>
        {isPresent(error)
          ? (
            <p class="field-error" role="alert">
              <CvText text={error} />
            </p>
          )
          : null}
        <div class="dialog__actions">
          <button
            type="button"
            tabindex={WEBKIT_TABINDEX}
            class="text-button"
            ref={cancelRef}
            disabled={busy}
            onClick={() => onCancel()}
          >
            <CvText text={cancelLabel} />
          </button>
          <TextButton
            className={offersSave ? "text-button" : "filled-button"}
            label={confirmLabel}
            disabled={busy}
            onClick={() => onConfirm()}
          />
          {offersSave
            ? (
              <TextButton
                className="filled-button"
                label={saveLabel}
                disabled={busy}
                onClick={() => onSave?.()}
              />
            )
            : null}
        </div>
      </div>
    </div>
  );
}
