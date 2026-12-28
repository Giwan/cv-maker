import { SPEAKER_ICON_PATH } from "../constants/icons.ts";
import { hasMessage } from "../guards.ts";
import { utteranceText } from "../read-aloud.ts";
import type { ListenButtonProps } from "../types/ui/read-aloud.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useReadAloud } from "./read-aloud-context.tsx";
import { speechSupported } from "./speech.ts";

export function ListenButton({ parts }: ListenButtonProps) {
  const strings = useStrings();
  const { speak } = useReadAloud();
  const utterance = utteranceText(parts);
  if (!speechSupported() || !hasMessage(utterance)) return null;
  return (
    <TextButton
      className="listen-button"
      iconPath={SPEAKER_ICON_PATH}
      iconSize={16}
      label=""
      ariaLabel={strings.common.listenInstructions}
      onClick={withValue(utterance, speak)}
    />
  );
}
