import type { CvAbbreviationToken } from "./types/cv-abbreviation.ts";

const CV_ABBREVIATION = /\bcv\b(?!-maker\b)(?!-data\.json)/gi;

function plainToken(text: string): CvAbbreviationToken {
  return { text, abbreviation: false };
}

function abbreviationToken(text: string): CvAbbreviationToken {
  return { text, abbreviation: true };
}

export function isCvAbbreviation(token: CvAbbreviationToken): boolean {
  return token.abbreviation;
}

export function cvAbbreviationTokens(text: string): CvAbbreviationToken[] {
  const tokens: CvAbbreviationToken[] = [];
  let cursor = 0;
  for (const match of text.matchAll(CV_ABBREVIATION)) {
    if (cursor < match.index) {
      tokens.push(plainToken(text.slice(cursor, match.index)));
    }
    tokens.push(abbreviationToken(match[0]));
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) tokens.push(plainToken(text.slice(cursor)));
  return tokens;
}
