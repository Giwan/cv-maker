import { WARNING_ICON_PATH } from "../constants/preview.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import type {
  MissingRequiredGroup,
  MissingSummaryProps,
} from "../types/ui/wizard.ts";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function missingLabelsText(group: MissingRequiredGroup): string {
  return `: ${group.missing.map((question) => question.label).join(", ")}`;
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
      <CvText text={missingLabelsText(group)} />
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
