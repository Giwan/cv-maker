import { useRef } from "preact/hooks";
import { ARIA_ROLE } from "../constants/ui.ts";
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
import type { ButtonVariant } from "../types/ui/fields.ts";
import { CvText } from "./cv-text.tsx";
import { ModalDialog } from "./primitives/modal-dialog.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";

function DialogContent({ title, message }: DialogContentProps) {
  return (
    <>
      <h1 class="dialog__title" id="dialog-title">
        <CvText text={title} />
      </h1>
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
): ButtonVariant {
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

  return (
    <ModalDialog
      labelledBy="dialog-title"
      describedBy="dialog-message"
      initialFocus={cancelRef}
      busy={busy}
      onCancel={onCancel}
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
    </ModalDialog>
  );
}
