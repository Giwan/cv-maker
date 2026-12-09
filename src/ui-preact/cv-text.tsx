import { CV_EXPANSION } from "../constants/cv.ts";
import { cvAbbreviationTokens, isCvAbbreviation } from "../cv-abbreviation.ts";
import type { CvTextProps } from "../types/ui/cv-text.ts";

export function CvText({ text }: CvTextProps) {
  return (
    <>
      {cvAbbreviationTokens(text).map((token, index) =>
        isCvAbbreviation(token)
          ? (
            <abbr key={index} title={CV_EXPANSION}>
              {token.text.toUpperCase()}
            </abbr>
          )
          : token.text
      )}
    </>
  );
}
