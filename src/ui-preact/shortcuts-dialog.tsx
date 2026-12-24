import { useRef } from "preact/hooks";
import { ARIA_ROLE } from "../constants/ui.ts";
import { shortcutHelpActions, shortcutKeysLabel } from "./shortcuts.ts";
import { useStrings } from "./locale-context.ts";
import { CvText } from "./cv-text.tsx";
import { dialogKeyDown, useDialogFocus } from "./dialog-frame.ts";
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
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(backdropRef, closeRef);

  const onKeyDown = (event: KeyboardEvent) => {
    dialogKeyDown(event, panelRef.current, onClose);
  };

  return (
    <div class="dialog-backdrop" ref={backdropRef}>
      <div
        class="dialog"
        role={ARIA_ROLE.dialog}
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        ref={panelRef}
        onKeyDown={onKeyDown}
      >
        <h2 class="dialog__title" id="shortcuts-title">
          <CvText text={strings.shortcuts.title} />
        </h2>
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
      </div>
    </div>
  );
}
