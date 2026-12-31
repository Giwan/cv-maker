import { useEffect, useState } from "preact/hooks";
import { SPEAKER_ICON_PATH } from "../constants/icons.ts";
import { UI_CLASS } from "../constants/ui.ts";
import { hasMessage } from "../guards.ts";
import { utteranceText } from "../read-aloud.ts";
import type { ListenButtonProps } from "../types/ui/read-aloud.ts";
import { useStrings } from "./locale-context.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useReadAloud } from "./read-aloud-context.tsx";
import {
  onSpeechEnd,
  speechActive,
  speechSupported,
  stopSpeaking,
} from "./speech.ts";

export function ListenButton({ parts }: ListenButtonProps) {
  const strings = useStrings();
  const { speak } = useReadAloud();
  const [speaking, setSpeaking] = useState(false);
  const utterance = utteranceText(parts);
  useEffect(() => onSpeechEnd(() => setSpeaking(false)), []);
  if (!speechSupported() || !hasMessage(utterance)) return null;
  const toggle = () => {
    if (speaking || speechActive()) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speak(utterance);
    setSpeaking(true);
  };
  return (
    <TextButton
      className={UI_CLASS.listenButton}
      iconPath={SPEAKER_ICON_PATH}
      iconSize={20}
      label=""
      ariaLabel={strings.common.listenInstructions}
      ariaPressed={speaking}
      onClick={toggle}
    />
  );
}
