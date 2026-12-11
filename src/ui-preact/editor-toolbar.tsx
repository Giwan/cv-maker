import {
  EDITOR_DOWNLOAD_ICON_PATH,
  EDITOR_SAVE_ICON_PATH,
  EDITOR_UPLOAD_ICON_PATH,
} from "../constants/icons.ts";
import { useRef } from "preact/hooks";
import { ARIA_ROLE, BUTTON_CLASS } from "../constants/ui.ts";
import { EDITOR_COPY } from "../constants/editor.ts";
import type { EditorToolbarProps } from "../types/ui/editor.ts";
import { FilledButton, OutlinedButton } from "./primitives/text-button.tsx";
import { HiddenFileInput } from "./primitives/hidden-file-input.tsx";

export function EditorToolbar(props: EditorToolbarProps) {
  const importInput = useRef<HTMLInputElement | null>(null);
  return (
    <div class="editor-toolbar" role={ARIA_ROLE.toolbar} aria-label="Acties">
      <FilledButton
        iconPath={EDITOR_SAVE_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.save}
        disabled={props.busy}
        onClick={props.onSave}
      />
      <OutlinedButton
        iconPath={EDITOR_DOWNLOAD_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.export}
        disabled={props.busy}
        onClick={props.onExport}
      />
      <OutlinedButton
        iconPath={EDITOR_UPLOAD_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.import}
        disabled={props.busy}
        onClick={() =>
          importInput.current?.click()}
      />
      <HiddenFileInput
        id="import-bestand"
        inputRef={importInput}
        accept="application/json,.json"
        onChange={(input) => {
          const file = input.files?.[0];
          if (file) {
            props.onImport(file);
          }
          input.value = "";
        }}
      />
      <a class={BUTTON_CLASS.text} href="/">{EDITOR_COPY.wizard}</a>
    </div>
  );
}
