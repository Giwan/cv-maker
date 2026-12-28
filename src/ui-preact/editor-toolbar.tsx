import { EDITOR_IMPORT_INPUT_ID } from "../constants/editor.ts";
import { JSON_ACCEPT } from "../constants/media.ts";
import { PAGE } from "../constants/menu.ts";
import {
  EDITOR_DOWNLOAD_ICON_PATH,
  EDITOR_SAVE_ICON_PATH,
  EDITOR_UPLOAD_ICON_PATH,
} from "../constants/icons.ts";
import { useRef } from "preact/hooks";
import { isPresent } from "../guards.ts";
import { ARIA_ROLE, BUTTON_CLASS } from "../constants/ui.ts";
import { activateControl } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import type { EditorToolbarProps } from "../types/ui/editor.ts";
import { FilledButton, OutlinedButton } from "./primitives/text-button.tsx";
import { HiddenFileInput } from "./primitives/hidden-file-input.tsx";

export function EditorToolbar(props: EditorToolbarProps) {
  const strings = useStrings();
  const importInput = useRef<HTMLInputElement | null>(null);
  const importFile = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (isPresent(file)) props.onImport(file);
    input.value = "";
  };
  return (
    <div
      class="editor-toolbar"
      role={ARIA_ROLE.group}
      aria-label={strings.editor.toolbarAriaLabel}
    >
      <FilledButton
        iconPath={EDITOR_SAVE_ICON_PATH}
        iconSize={18}
        label={strings.editor.save}
        disabled={props.busy}
        onClick={props.onSave}
      />
      <OutlinedButton
        iconPath={EDITOR_DOWNLOAD_ICON_PATH}
        iconSize={18}
        label={strings.editor.export}
        disabled={props.busy}
        onClick={props.onExport}
      />
      <OutlinedButton
        iconPath={EDITOR_UPLOAD_ICON_PATH}
        iconSize={18}
        label={strings.editor.import}
        disabled={props.busy}
        onClick={activateControl(importInput)}
      />
      <HiddenFileInput
        id={EDITOR_IMPORT_INPUT_ID}
        inputRef={importInput}
        accept={JSON_ACCEPT}
        onChange={importFile}
      />
      <a class={BUTTON_CLASS.text} href={PAGE.wizard}>
        {strings.editor.wizard}
      </a>
    </div>
  );
}
