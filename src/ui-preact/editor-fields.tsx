import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { TRASH_ICON_PATH } from "../constants/icons.ts";
import { scaffoldLocalisedText } from "../application/question-locales.ts";
import { localeName, localisedGet, localisedSet } from "../locales.ts";
import { hasContent, isEmpty, isString, orElse } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import { useEditorLocales } from "./editor-locale-context.ts";
import { controlValue } from "./dom-events.ts";
import { CheckboxInput } from "./primitives/checkbox-input.tsx";
import { FieldLabel } from "./primitives/field-label.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import type { Locale, LocalisedText } from "../types/locale.ts";
import type {
  EditorCheckboxProps,
  EditorFieldProps,
  EditorGridProps,
  EditorInputProps,
  EditorLocaleFieldProps,
  EditorLocalisedInputProps,
  EditorMetaProps,
  EditorOptionLocaleInputProps,
  EditorOptionRowProps,
  EditorOptionsInputProps,
  EditorSelectInputProps,
} from "../types/ui/editor.ts";
import { OptionItem } from "./primitives/option-item.tsx";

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
        onInput={controlValue(onInput)}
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
        onInput={controlValue(onInput)}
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
        onChange={controlValue(onChange)}
      >
        {options.map((option) => (
          <OptionItem key={option.value} option={option} />
        ))}
      </select>
    </EditorField>
  );
}

function localisedTextIsEmpty(text: LocalisedText): boolean {
  if (isString(text)) return isEmpty(text);
  return !Object.values(text).some((value) => hasContent(value));
}

function optionalLocalisedValue(
  optional: boolean,
  text: LocalisedText,
): LocalisedText | undefined {
  return optional && localisedTextIsEmpty(text) ? undefined : text;
}

function EditorLocaleField(
  { locale, value, onText }: EditorLocaleFieldProps,
) {
  return (
    <label class="editor-locale-field">
      <span class="editor-locale-field__tag">
        {localeName(locale)}
      </span>
      <input
        type="text"
        tabindex={WEBKIT_TABINDEX}
        value={value}
        onInput={localeTextInput(locale, onText)}
      />
    </label>
  );
}

export function EditorLocalisedInput(
  { label, text, optional = false, onChange }: EditorLocalisedInputProps,
) {
  const { locales, canonical } = useEditorLocales();
  const applyText = (locale: Locale, value: string) => {
    const base = scaffoldLocalisedText(
      orElse(text, ""),
      locales,
      canonical,
    );
    const next = localisedSet(base, locale, canonical, value);
    onChange(optionalLocalisedValue(optional, next));
  };
  return (
    <EditorField label={label}>
      <div class="editor-locale-fields">
        {locales.map((locale) => (
          <EditorLocaleField
            key={locale}
            locale={locale}
            value={localisedGet(text, locale, canonical)}
            onText={applyText}
          />
        ))}
      </div>
    </EditorField>
  );
}

function optionTextAt(
  index: number,
  setText: (index: number, locale: Locale, value: string) => void,
) {
  return (locale: Locale, value: string) => setText(index, locale, value);
}

function optionRemove(
  index: number,
  remove: (index: number) => void,
) {
  return () => remove(index);
}

function localeTextInput(
  locale: Locale,
  onText: (locale: Locale, value: string) => void,
) {
  return controlValue((value) => onText(locale, value));
}

function EditorOptionLocaleInput(
  { option, index, locale, canonical, onText }: EditorOptionLocaleInputProps,
) {
  const strings = useStrings();
  return (
    <input
      type="text"
      tabindex={WEBKIT_TABINDEX}
      aria-label={`${strings.editor.optionIndexLabel(index)} — ${
        localeName(locale)
      }`}
      value={localisedGet(option, locale, canonical)}
      onInput={localeTextInput(locale, onText)}
    />
  );
}

function EditorOptionRow(
  { option, index, locales, canonical, onText, onRemove }: EditorOptionRowProps,
) {
  const strings = useStrings();
  return (
    <div class="editor-option-row">
      <span class="editor-option-row__index">
        {strings.editor.optionIndexLabel(index)}
      </span>
      {locales.map((locale) => (
        <EditorOptionLocaleInput
          key={locale}
          option={option}
          index={index}
          locale={locale}
          canonical={canonical}
          onText={onText}
        />
      ))}
      <TextButton
        label=""
        ariaLabel={strings.editor.removeOptionAriaLabel}
        iconPath={TRASH_ICON_PATH}
        onClick={onRemove}
      />
    </div>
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
          <EditorOptionRow
            key={index}
            option={option}
            index={index}
            locales={locales}
            canonical={canonical}
            onText={optionTextAt(index, setOptionText)}
            onRemove={optionRemove(index, removeOption)}
          />
        ))}
        <TextButton
          label={strings.editor.addOptionLabel}
          onClick={addOption}
        />
      </div>
    </EditorField>
  );
}
