import { WARNING_ICON_PATH } from "../constants/preview.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import type {
  MissingRequiredGroup,
  MissingSummaryProps,
} from "../types/ui/wizard.ts";
import { Notice } from "./notice.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function missingLabels(group: MissingRequiredGroup): string {
  return group.missing.map((question) => question.label).join(", ");
}

function MissingGroupLine(
  { group, onGoToStep }: {
    group: MissingRequiredGroup;
    onGoToStep: (stepIndex: number) => void;
  },
) {
  return (
    <li>
      <TextButton
        label={group.step.title}
        onClick={() => onGoToStep(group.stepIndex)}
      />
      {`: ${missingLabels(group)}`}
    </li>
  );
}

export function MissingSummary({ groups, onGoToStep }: MissingSummaryProps) {
  return (
    <Notice iconPath={WARNING_ICON_PATH}>
      <p>{WIZARD_COPY.missingSummaryIntro}</p>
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
