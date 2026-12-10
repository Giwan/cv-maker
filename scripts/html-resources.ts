const RESOURCE_TAG =
  /<(?:audio|embed|iframe|img|link|object|script|source|track|video)\b[^>]*>/gi;
const EXTERNAL_RESOURCE_ATTRIBUTE =
  /\s(?:data|href|poster|src|srcset)=["'][^"']*https?:\/\//i;
const EXTERNAL_CSS_URL = /url\(\s*["']?https?:\/\//i;

function resourceTags(html: string): string[] {
  return [...html.matchAll(RESOURCE_TAG)].map((match) => match[0]);
}

function referencesExternalResource(tag: string): boolean {
  return EXTERNAL_RESOURCE_ATTRIBUTE.test(tag);
}

export function hasExternalResourceReference(html: string): boolean {
  return resourceTags(html).some(referencesExternalResource) ||
    EXTERNAL_CSS_URL.test(html);
}
