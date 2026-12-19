import { useEffect, useRef } from "preact/hooks";
import type { RefObject } from "preact";
import { ARIA_ROLE, DIALOG_KEY } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type {
  ConfirmDialogProps,
  DialogActionsProps,
  DialogContentProps,
  DialogErrorProps,
  DialogFeedbackProps,
  DialogNoticeProps,
  DialogSaveProps,
} from "../types/ui/export.ts";
import type { TextButtonVariant } from "../types/ui/fields.ts";
import { CvText } from "./cv-text.tsx";
import { trapTabKey } from "./focus-trap.ts";
import { restoreFocus } from "./dom-focus.ts";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";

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

function useDialogFocus(
  backdrop: RefObject<HTMLDivElement>,
  initialFocus: RefObject<HTMLButtonElement>,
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

function DialogContent({ title, message }: DialogContentProps) {
  return (
    <>
      <h2 class="dialog__title" id="dialog-title">
        <CvText text={title} />
      </h2>
      <p class="dialog__message" id="dialog-message">
        <CvText text={message} />
      </p>
    </>
  );
}

function DialogError({ error }: DialogErrorProps) {
  if (!isPresent(error)) return null;
  return (
    <FieldError>
      <CvText text={error} />
    </FieldError>
  );
}

function DialogNotice({ notice }: DialogNoticeProps) {
  if (!isPresent(notice)) return null;
  return (
    <p class="dialog__status" role={ARIA_ROLE.status}>
      <CvText text={notice} />
    </p>
  );
}

function DialogFeedback({ error, notice }: DialogFeedbackProps) {
  return (
    <>
      <DialogError error={error} />
      <DialogNotice notice={notice} />
    </>
  );
}

function DialogSaveButton({ save, busy }: DialogSaveProps) {
  if (!isPresent(save)) return null;
  return (
    <FilledButton
      label={save.label}
      disabled={busy}
      onClick={save.onSave}
    />
  );
}

function confirmButtonVariant(
  save: DialogSaveProps["save"],
): TextButtonVariant {
  return isPresent(save) ? "text" : "filled";
}

function DialogActions(
  {
    cancelLabel,
    confirmLabel,
    onCancel,
    onConfirm,
    save,
    busy = false,
    cancelRef,
  }: DialogActionsProps,
) {
  return (
    <div class="dialog__actions">
      <TextButton
        label={cancelLabel}
        buttonRef={cancelRef}
        disabled={busy}
        onClick={onCancel}
      />
      <TextButton
        variant={confirmButtonVariant(save)}
        label={confirmLabel}
        disabled={busy}
        onClick={onConfirm}
      />
      <DialogSaveButton save={save} busy={busy} />
    </div>
  );
}

export function ConfirmDialog(
  {
    title,
    message,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onCancel,
    save,
    busy = false,
    error,
    notice,
  }: ConfirmDialogProps,
) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(backdropRef, cancelRef);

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
        <DialogContent title={title} message={message} />
        <DialogFeedback error={error} notice={notice} />
        <DialogActions
          cancelLabel={cancelLabel}
          confirmLabel={confirmLabel}
          onCancel={onCancel}
          onConfirm={onConfirm}
          save={save}
          busy={busy}
          cancelRef={cancelRef}
        />
      </div>
    </div>
  );
}
