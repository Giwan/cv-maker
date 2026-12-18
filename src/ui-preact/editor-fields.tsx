import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { TRASH_ICON_PATH } from "../constants/icons.ts";
import { scaffoldLocalisedText } from "../application/question-locales.ts";
import { localeName, localisedGet, localisedSet } from "../locales.ts";
import { hasContent, isEmpty } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { CheckboxInput } from "./primitives/checkbox-input.tsx";
import { FieldLabel } from "./primitives/field-label.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import type { Locale, LocalisedText } from "../types/locale.ts";
import type {
  EditorCheckboxProps,
  EditorFieldProps,
  EditorGridProps,
  EditorInputProps,
  EditorLocalisedInputProps,
  EditorMetaProps,
  EditorOptionsInputProps,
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

function localisedTextIsEmpty(text: LocalisedText): boolean {
  if (typeof text === "string") return isEmpty(text);
  return !Object.values(text).some((value) => hasContent(value));
}

export function EditorLocalisedInput(
  { label, text, optional = false, onChange }: EditorLocalisedInputProps,
) {
  const { locales, canonical } = useEditorLocales();
  const handleInput = (locale: Locale) => (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const base = scaffoldLocalisedText(
      text ?? "",
      locales,
      canonical,
    );
    const next = localisedSet(base, locale, canonical, input.value);
    onChange(
      optional && localisedTextIsEmpty(next) ? undefined : next,
    );
  };
  return (
    <EditorField label={label}>
      <div class="editor-locale-fields">
        {locales.map((locale) => (
          <label class="editor-locale-field" key={locale}>
            <span class="editor-locale-field__tag">
              {localeName(locale)}
            </span>
            <input
              type="text"
              tabindex={WEBKIT_TABINDEX}
              value={localisedGet(text, locale, canonical)}
              onInput={handleInput(locale)}
            />
          </label>
        ))}
      </div>
    </EditorField>
  );
}

export function EditorOptionsInput(
  { options, onChange }: EditorOptionsInputProps,
) {
  const strings = useStrings();
  const { locales, canonical } = useEditorLocales();
  const setOptionText = (index: number, locale: Locale, value: string) => {
    const next = [...options];
    const base = scaffoldLocalisedText(options[index], locales, canonical);
    next[index] = localisedSet(base, locale, canonical, value);
    onChange(next);
  };
  const addOption = () => {
    onChange([
      ...options,
      scaffoldLocalisedText("", locales, canonical),
    ]);
  };
  const removeOption = (index: number) => {
    onChange(options.filter((_, position) => position !== index));
  };
  return (
    <EditorField label={strings.editor.optionsLabel}>
      <div class="editor-options">
        {options.map((option, index) => (
          <div class="editor-option-row" key={index}>
            <span class="editor-option-row__index">
              {strings.editor.optionIndexLabel(index)}
            </span>
            {locales.map((locale) => (
              <input
                key={locale}
                type="text"
                tabindex={WEBKIT_TABINDEX}
                aria-label={`${strings.editor.optionIndexLabel(index)} — ${
                  localeName(locale)
                }`}
                value={localisedGet(option, locale, canonical)}
                onInput={(event) =>
                  setOptionText(index, locale, event.currentTarget.value)}
              />
            ))}
            <TextButton
              label=""
              ariaLabel={strings.editor.removeOptionAriaLabel}
              iconPath={TRASH_ICON_PATH}
              onClick={() =>
                removeOption(index)}
            />
          </div>
        ))}
        <TextButton
          label={strings.editor.addOptionLabel}
          onClick={addOption}
        />
      </div>
    </EditorField>
  );
}
