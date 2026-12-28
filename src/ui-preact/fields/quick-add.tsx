import { useState } from "preact/hooks";
import { ADD_ICON_PATH } from "../../constants/icons.ts";
import { ARIA_ROLE, UI_CLASS } from "../../constants/ui.ts";
import { isEmpty } from "../../guards.ts";
import { appendTextLine } from "../../text-lines.ts";
import type {
  QuickAddProps,
  QuickAddSuggestionProps,
} from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { withValue } from "../dom-events.ts";
import { useStrings } from "../locale-context.ts";
import { TextButton } from "../primitives/text-button.tsx";
import { LocalStatus } from "../primitives/local-status.tsx";
import {
  quickAddSuggestionDisabled,
  quickAddSuggestions,
} from "./quick-add-shape.ts";
import { useQuickAddEnabled } from "./quick-add-context.ts";

function QuickAddSuggestion(
  { suggestion, disabled, onSelect }: QuickAddSuggestionProps,
) {
  return (
    <TextButton
      className={UI_CLASS.quickAddSuggestion}
      iconPath={ADD_ICON_PATH}
      label={suggestion}
      disabled={disabled}
      onClick={withValue(suggestion, onSelect)}
    />
  );
}

export function QuickAdd(
  { qid, value, maxLength, onAnswer }: QuickAddProps,
) {
  const strings = useStrings();
  const enabled = useQuickAddEnabled();
  const [announcement, setAnnouncement] = useState("");
  const suggestions = quickAddSuggestions(qid, strings, enabled);
  if (isEmpty(suggestions)) return null;

  const add = (suggestion: string) => {
    onAnswer(qid, appendTextLine(value, suggestion));
    setAnnouncement(strings.fields.quickAddAddedText(suggestion));
  };

  return (
    <div
      class={UI_CLASS.quickAdd}
      role={ARIA_ROLE.group}
      aria-label={strings.fields.quickAddLabel}
    >
      <span class={UI_CLASS.quickAddLabel}>
        <CvText text={strings.fields.quickAddLabel} />
      </span>
      <div class={UI_CLASS.quickAddSuggestions}>
        {suggestions.map((suggestion) => (
          <QuickAddSuggestion
            key={suggestion}
            suggestion={suggestion}
            disabled={quickAddSuggestionDisabled(value, suggestion, maxLength)}
            onSelect={add}
          />
        ))}
      </div>
      <LocalStatus text={announcement} />
    </div>
  );
}
