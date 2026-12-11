import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { CheckboxInput } from "./primitives/checkbox-input.tsx";
import { FieldLabel } from "./primitives/field-label.tsx";
import type {
  EditorCheckboxProps,
  EditorFieldProps,
  EditorGridProps,
  EditorInputProps,
  EditorMetaProps,
  EditorSelectInputProps,
} from "../types/ui/editor.ts";

export function EditorGrid({ children }: EditorGridProps) {
  return <div class="editor-grid">{children}</div>;
}

export function EditorMeta({ children }: EditorMetaProps) {
  return <span class="editor-qid">{children}</span>;
}

export function EditorField({ label, children }: EditorFieldProps) {
  return (
    <label class="field">
      <FieldLabel>{label}</FieldLabel>
      {children}
    </label>
  );
}

export function EditorTextInput(
  { label, value, onInput }: EditorInputProps,
) {
  return (
    <EditorField label={label}>
      <input
        type="text"
        tabindex={WEBKIT_TABINDEX}
        value={value}
        onInput={(event) => onInput(event.currentTarget.value)}
      />
    </EditorField>
  );
}

export function EditorTextArea(
  { label, value, onInput }: EditorInputProps,
) {
  return (
    <EditorField label={label}>
      <textarea
        rows={3}
        tabindex={WEBKIT_TABINDEX}
        value={value}
        onInput={(event) => onInput(event.currentTarget.value)}
      />
    </EditorField>
  );
}

export function EditorCheckbox(
  { label, checked, onChange }: EditorCheckboxProps,
) {
  return (
    <label class="choice">
      <CheckboxInput
        checked={checked}
        onToggle={onChange}
      />
      {label}
    </label>
  );
}

export function EditorSelect(
  { label, value, options, onChange }: EditorSelectInputProps,
) {
  return (
    <EditorField label={label}>
      <select
        tabindex={WEBKIT_TABINDEX}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </EditorField>
  );
}
