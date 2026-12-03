import { useEffect, useRef } from "preact/hooks";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import type { ConfirmDialogProps } from "../types/ui/export.ts";
import { TextButton } from "./primitives/text-button.tsx";

const ESCAPE_KEY = "Escape";

function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === ESCAPE_KEY;
}

export function ConfirmDialog(
  { title, message, confirmLabel, cancelLabel, onConfirm, onCancel }:
    ConfirmDialogProps,
) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (isEscapeKey(event)) onCancel();
  };

  return (
    <div class="dialog-backdrop">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        onKeyDown={onKeyDown}
      >
        <h2 class="dialog__title" id="dialog-title">{title}</h2>
        <p class="dialog__message" id="dialog-message">{message}</p>
        <div class="dialog__actions">
          <button
            type="button"
            tabindex={WEBKIT_TABINDEX}
            class="text-button"
            ref={cancelRef}
            onClick={() => onCancel()}
          >
            {cancelLabel}
          </button>
          <TextButton
            className="filled-button"
            label={confirmLabel}
            onClick={() => onConfirm()}
          />
        </div>
      </div>
    </div>
  );
}
