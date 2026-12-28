import { useId } from "preact/hooks";
import { SUPPORTED_LOCALES } from "../constants/locale.ts";
import { localeLanguageCode, localeName } from "../locales.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import { TRANSLATE_ICON_PATH } from "../constants/icons.ts";
import { withValue } from "./dom-events.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";
import { RadioInput } from "./primitives/radio-input.tsx";
import type { Locale } from "../types/locale.ts";
import type { LocaleChoiceProps } from "../types/ui/locale.ts";
import { Icon } from "./primitives/icon.tsx";

function localeShortLabel(locale: Locale): string {
  return localeLanguageCode(locale).toUpperCase();
}

function isActiveLocale(option: Locale, active: Locale): boolean {
  return option === active;
}

function LocaleChoice(
  { option, active, groupName, onChoose }: LocaleChoiceProps,
) {
  const strings = useStrings();
  return (
    <label class="locale-switcher__choice">
      <RadioInput
        name={groupName}
        value={option}
        ariaLabel={strings.locale.choiceLabel(
          localeName(option),
          localeShortLabel(option),
        )}
        checked={isActiveLocale(option, active)}
        onSelect={withValue(option, onChoose)}
      />
      <span class="locale-switcher__text" lang={option}>
        <span class="locale-switcher__full">{localeName(option)}</span>
        <span class="locale-switcher__short">{localeShortLabel(option)}</span>
      </span>
    </label>
  );
}

export function LocaleSwitcher() {
  const { locale, setLocale } = useUiLocale();
  const strings = useStrings();
  const groupName = useId();
  return (
    <div class="locale-switcher-field">
      <Icon
        path={TRANSLATE_ICON_PATH}
        size={20}
        className="locale-switcher__icon"
      />
      <div
        class="locale-switcher"
        role={ARIA_ROLE.radiogroup}
        aria-label={strings.locale.label}
      >
        {SUPPORTED_LOCALES.map((option) => (
          <LocaleChoice
            key={option}
            option={option}
            active={locale}
            groupName={groupName}
            onChoose={setLocale}
          />
        ))}
      </div>
    </div>
  );
}
