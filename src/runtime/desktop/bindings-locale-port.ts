import { isPresent } from "../../guards.ts";
import type { Locale } from "../../types/locale.ts";
import type { SetUiLocaleBinding } from "../../types/ui/locale.ts";
import { codecBinding } from "./binding-codec.ts";

function installedSetUiLocaleBinding(): SetUiLocaleBinding | null {
  const candidate = (globalThis as {
    bindings?: { setUiLocale?: SetUiLocaleBinding };
  }).bindings;
  return isPresent(candidate?.setUiLocale) ? candidate.setUiLocale : null;
}

export async function syncNativeUiLocale(
  locale: Locale,
  binding: SetUiLocaleBinding | null = installedSetUiLocaleBinding(),
): Promise<void> {
  if (!isPresent(binding)) return;
  await codecBinding(binding)({ locale });
}

let publicationQueue: Promise<void> = Promise.resolve();

function settled(publication: Promise<void>): Promise<void> {
  return publication.then(
    () => undefined,
    () => undefined,
  );
}

export function publishNativeUiLocale(
  locale: Locale,
  binding: SetUiLocaleBinding | null = installedSetUiLocaleBinding(),
): Promise<void> {
  const publication = publicationQueue
    .catch(() => undefined)
    .then(() => syncNativeUiLocale(locale, binding));
  publicationQueue = settled(publication);
  return publication;
}
