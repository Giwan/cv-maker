import { useRef } from "preact/hooks";
import { shortcutHelpActions, shortcutKeysLabel } from "./shortcuts.ts";
import { useStrings } from "./locale-context.ts";
import { CvText } from "./cv-text.tsx";
import { ModalDialog } from "./primitives/modal-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import type {
  ShortcutHelpRowProps,
  ShortcutsDialogProps,
} from "../types/ui/shortcuts.ts";

function ShortcutHelpRow({ action }: ShortcutHelpRowProps) {
  const strings = useStrings();
  return (
    <li class="shortcuts-row">
      <span class="shortcuts-row__action">
        <CvText text={strings.shortcuts.actions[action]} />
      </span>
      <kbd class="shortcuts-row__keys">{shortcutKeysLabel(action)}</kbd>
    </li>
  );
}

export function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
  const strings = useStrings();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  return (
    <ModalDialog
      labelledBy="shortcuts-title"
      initialFocus={closeRef}
      onCancel={onClose}
    >
      <h1 class="dialog__title" id="shortcuts-title">
        <CvText text={strings.shortcuts.title} />
      </h1>
      <ul class="shortcuts-list">
        {shortcutHelpActions().map((action) => (
          <ShortcutHelpRow key={action} action={action} />
        ))}
      </ul>
      <div class="dialog__actions">
        <TextButton
          label={strings.shortcuts.closeLabel}
          buttonRef={closeRef}
          onClick={onClose}
        />
      </div>
    </ModalDialog>
  );
}
