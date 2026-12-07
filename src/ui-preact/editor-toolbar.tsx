import { useRef } from "preact/hooks";
import {
  EDITOR_COPY,
  EDITOR_DOWNLOAD_ICON_PATH,
  EDITOR_SAVE_ICON_PATH,
  EDITOR_UPLOAD_ICON_PATH,
} from "../constants/editor.ts";
import type { EditorToolbarProps } from "../types/ui/editor.ts";
import { TextButton } from "./primitives/text-button.tsx";

export function EditorToolbar(props: EditorToolbarProps) {
  const importInput = useRef<HTMLInputElement | null>(null);
  return (
    <div class="editor-toolbar" role="toolbar" aria-label="Acties">
      <TextButton
        className="filled-button"
        iconPath={EDITOR_SAVE_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.save}
        disabled={props.busy}
        onClick={props.onSave}
      />
      <TextButton
        className="outlined-button"
        iconPath={EDITOR_DOWNLOAD_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.export}
        disabled={props.busy}
        onClick={props.onExport}
      />
      <TextButton
        className="outlined-button"
        iconPath={EDITOR_UPLOAD_ICON_PATH}
        iconSize={18}
        label={EDITOR_COPY.import}
        disabled={props.busy}
        onClick={() => importInput.current?.click()}
      />
      <input
        id="import-bestand"
        ref={importInput}
        type="file"
        accept="application/json,.json"
        class="visually-hidden"
        tabindex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) props.onImport(file);
          event.currentTarget.value = "";
        }}
      />
      <a class="text-button" href="/">{EDITOR_COPY.wizard}</a>
    </div>
  );
}
