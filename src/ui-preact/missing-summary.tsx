import { WARNING_ICON_PATH } from "../constants/icons.ts";
import { joinList } from "../text-list.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import type {
  MissingGroupLineProps,
  MissingRequiredGroup,
  MissingSummaryProps,
} from "../types/ui/wizard.ts";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function missingLabelsText(group: MissingRequiredGroup): string {
  return `: ${joinList(group.missing.map((question) => question.label))}`;
}

function MissingGroupLine({ group, onGoToStep }: MissingGroupLineProps) {
  return (
    <li>
      <TextButton
        label={group.step.title}
        onClick={withValue(group.stepIndex, onGoToStep)}
      />
      <CvText text={missingLabelsText(group)} />
    </li>
  );
}

export function MissingSummary({ groups, onGoToStep }: MissingSummaryProps) {
  const strings = useStrings();
  return (
    <Notice iconPath={WARNING_ICON_PATH}>
      <p>{strings.wizard.missingSummaryIntro}</p>
      <ul>
        {groups.map((group) => (
          <MissingGroupLine
            key={group.step.id}
            group={group}
            onGoToStep={onGoToStep}
          />
        ))}
      </ul>
    </Notice>
  );
}
