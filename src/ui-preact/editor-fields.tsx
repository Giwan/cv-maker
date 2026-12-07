import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import type {
  EditorFieldProps,
  EditorSelectOption,
} from "../types/ui/editor.ts";

export function EditorField({ label, children }: EditorFieldProps) {
  return (
    <label class="field">
      <span class="field-label">{label}</span>
      {children}
    </label>
  );
}

export function EditorTextInput(
  { label, value, onInput }: {
    label: string;
    value: string;
    onInput(value: string): void;
  },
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
  { label, value, onInput }: {
    label: string;
    value: string;
    onInput(value: string): void;
  },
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
  { label, checked, onChange }: {
    label: string;
    checked: boolean;
    onChange(checked: boolean): void;
  },
) {
  return (
    <label class="choice">
      <input
        type="checkbox"
        tabindex={WEBKIT_TABINDEX}
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      {label}
    </label>
  );
}

export function EditorSelect(
  { label, value, options, onChange }: {
    label: string;
    value: string;
    options: EditorSelectOption[];
    onChange(value: string): void;
  },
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
