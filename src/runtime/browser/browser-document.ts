import { isPresent } from "../../guards.ts";

function documentCandidate(): Document | null {
  return (globalThis as { document?: Document }).document ?? null;
}

export function installedDocument(): Document | null {
  const candidate = documentCandidate();
  return isPresent(candidate?.createElement) ? candidate : null;
}

export function installedDocumentWithBody(): Document | null {
  const candidate = installedDocument();
  return isPresent(candidate?.body) ? candidate : null;
}
