import type { PrimitiveChildrenProps } from "./primitives.ts";
import type { Locale } from "../locale.ts";

export interface ReadAloud {
  speak: (utterance: string) => void;
}

export interface ReadAloudProviderProps extends PrimitiveChildrenProps {
  lang: Locale;
}

export interface ListenButtonProps {
  parts: readonly (string | undefined)[];
  className?: string;
}
