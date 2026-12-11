import { useEffect, useRef } from "preact/hooks";
import { ARIA_ROLE, DIALOG_KEY } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type { ConfirmDialogProps } from "../types/ui/export.ts";
import { CvText } from "./cv-text.tsx";
import { trapTabKey } from "./focus-trap.ts";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";

function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.escape;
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
      event.stopPropagation();
      if (!busy) onCancel();
      return;
    }
    if (isPresent(panelRef.current)) {
      trapTabKey(event, panelRef.current);
      event.stopPropagation();
    }
  };

  return (
    <div class="dialog-backdrop" ref={backdropRef}>
      <div
        class="dialog"
        role={ARIA_ROLE.dialog}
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
            <FieldError>
              <CvText text={error} />
            </FieldError>
          )
          : null}
        <div class="dialog__actions">
          <TextButton
            label={cancelLabel}
            buttonRef={cancelRef}
            disabled={busy}
            onClick={() => onCancel()}
          />
          <TextButton
            variant={offersSave ? "text" : "filled"}
            label={confirmLabel}
            disabled={busy}
            onClick={() => onConfirm()}
          />
          {offersSave
            ? (
              <FilledButton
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
