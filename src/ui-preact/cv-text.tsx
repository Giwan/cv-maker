import { CV_EXPANSION } from "../constants/cv.ts";
import { cvAbbreviationTokens, isCvAbbreviation } from "../cv-abbreviation.ts";
import type { CvTextProps, CvTokenProps } from "../types/ui/cv-text.ts";

function CvToken({ token }: CvTokenProps) {
  if (!isCvAbbreviation(token)) return <>{token.text}</>;
  return <abbr title={CV_EXPANSION}>{token.text.toUpperCase()}</abbr>;
}

export function CvText({ text }: CvTextProps) {
  return (
    <>
      {cvAbbreviationTokens(text).map((token, index) => (
        <CvToken key={index} token={token} />
      ))}
    </>
  );
}
