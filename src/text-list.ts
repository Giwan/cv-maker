const LIST_SEPARATOR = ", ";

export function joinList(items: readonly string[]): string {
  return items.join(LIST_SEPARATOR);
}
