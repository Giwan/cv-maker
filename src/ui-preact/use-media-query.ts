import { DOM_EVENT } from "../constants/dom-events.ts";
import { useEffect, useState } from "preact/hooks";
import { isPresent, orFalse } from "../guards.ts";

function matchMedia(query: string): MediaQueryList | null {
  const candidate = (globalThis as {
    matchMedia?: (mediaQuery: string) => MediaQueryList;
  }).matchMedia;
  return isPresent(candidate) ? candidate.call(globalThis, query) : null;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => orFalse(matchMedia(query)?.matches),
  );
  useEffect(() => {
    const media = matchMedia(query);
    if (!isPresent(media)) {
      setMatches(false);
      return;
    }
    const onChange = () => setMatches(media.matches);
    media.addEventListener(DOM_EVENT.change, onChange);
    onChange();
    return () => media.removeEventListener(DOM_EVENT.change, onChange);
  }, [query]);
  return matches;
}
