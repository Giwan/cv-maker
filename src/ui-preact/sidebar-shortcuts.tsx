import { KEYBOARD_ICON_PATH } from "../constants/icons.ts";
import { SHORTCUT_ACTION } from "../constants/shortcuts.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import type { SidebarShortcutsProps } from "../types/ui/shortcuts.ts";
import { CvText } from "./cv-text.tsx";
import { useStrings } from "./locale-context.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { shortcutKeysLabel } from "./shortcuts.ts";

export function SidebarShortcuts({ onOpen }: SidebarShortcutsProps) {
  const strings = useStrings();
  return (
    <TextButton
      className="sidebar-shortcuts"
      iconPath={KEYBOARD_ICON_PATH}
      iconSize={17}
      label={strings.shortcuts.openLabel}
      ariaLabel={strings.shortcuts.openLabel}
      ariaHaspopup={ARIA_ROLE.dialog}
      onClick={onOpen}
    >
      <span class="sidebar-shortcuts__label">
        <CvText text={strings.shortcuts.openLabel} />
      </span>
      <kbd class="sidebar-shortcuts__key">
        {shortcutKeysLabel(SHORTCUT_ACTION.help)}
      </kbd>
    </TextButton>
  );
}
