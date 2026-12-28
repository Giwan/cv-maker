import { useEffect, useRef } from "preact/hooks";
import { isPresent } from "../../guards.ts";
import type { ModalDialogProps } from "../../types/ui/primitives.ts";
import { restoreFocus } from "../dom-focus.ts";
import { trapTabKey } from "../focus-trap.ts";

function useModalLifecycle(initialFocus: ModalDialogProps["initialFocus"]) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isPresent(dialog)) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialog.showModal();
    initialFocus.current?.focus();
    return function closeAndRestoreFocus(): void {
      dialog.close();
      restoreFocus(previouslyFocused);
    };
  }, []);
  return dialogRef;
}

function isolateDialogKeys(
  dialogRef: ReturnType<typeof useModalLifecycle>,
) {
  return function handleDialogKeyDown(event: KeyboardEvent): void {
    const dialog = dialogRef.current;
    if (isPresent(dialog)) trapTabKey(event, dialog);
    event.stopPropagation();
  };
}

function cancelOnRequest(onCancel: () => void, busy: boolean) {
  return function handleCancelRequest(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!busy) onCancel();
  };
}

export function ModalDialog(
  {
    children,
    labelledBy,
    describedBy,
    initialFocus,
    busy = false,
    onCancel,
  }: ModalDialogProps,
) {
  const dialogRef = useModalLifecycle(initialFocus);
  return (
    <dialog
      class="dialog"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      ref={dialogRef}
      onKeyDown={isolateDialogKeys(dialogRef)}
      onCancel={cancelOnRequest(onCancel, busy)}
    >
      {children}
    </dialog>
  );
}
