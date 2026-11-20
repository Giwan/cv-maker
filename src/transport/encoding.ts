/**
 * Transport-encodering: `Uint8Array` kan niet als JSON over de lijn, dus hij
 * wordt als `{ __bytes: base64 }` verpakt. `encodeValue` en `decodeValue` lopen
 * de hele structuur af. De webview heeft dezelfde logica in
 * `src/ui/transport.js`.
 */

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function encodeValue(value: unknown): unknown {
  if (value instanceof Uint8Array) return { __bytes: toBase64(value) };
  if (Array.isArray(value)) return value.map(encodeValue);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = encodeValue(item);
    }
    return result;
  }
  return value;
}

export function decodeValue(value: unknown): unknown {
  // Een echte Uint8Array (bijvoorbeeld als retourwaarde van de bridge) blijft
  // intact; alleen de `__bytes`-vorm wordt omgezet.
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) return value.map(decodeValue);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.__bytes === "string") return fromBase64(record.__bytes);
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(record)) {
      result[key] = decodeValue(item);
    }
    return result;
  }
  return value;
}
